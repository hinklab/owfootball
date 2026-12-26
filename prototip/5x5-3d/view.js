/* OWFootball 5x5 3D sinov: kamera, belgilar, boshqaruv, ovoz va hisobot.
   Match qoidalari ../5x5/sim.js da, 3D sahna sahna.js da, tana tana.js da, harakat harakat.js da. */
(function () {
  'use strict';
  const S = window.Sim, { L, W, GW, GH, DT, clamp, hyp } = S;
  const $ = (id) => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d');
  const C = { biz: '#35d0c3', oq: '#eef1f5', zar: '#ffc94d' };
  let sahna = null;
  try { sahna = window.Sahna($('v')); } catch (e) { console.warn(e); $('v').hidden = true; $('yoq3d').hidden = false; $('soz').hidden = true; return; }
  const { marks, fx, dust, soya, parse } = sahna, harakat = window.Harakat();

  let VW = 0, VH = 0, K = 1, m = null, mode = 'menyu', opts = {}, camMode = 0;
  let acc = 0, last = 0, slowT = 0, ff = false, ffTime = 0, realTime = 0, t = 0;
  let trail = [], zoneV = { x: 0, y: 0 }, netV = [0, 0], bigT = 0, answers = {}, streak = 0, laneV = 1, frames = 0, drilled = false, rawDt = 0;
  let kiyim = null; // karyeradagi o'z formangiz va ismingiz: { forma, ism }
  let tom = null; // aqlni kuzatish: { seed, kim, tez, tur }. O'zi o'ziga qarshi match, faqat sinov sahifasida
  let kar = null; // karyera matchi: { soz, tugadi, kirdi } yoki { mashq, tugadi }. Sinov sahifasida doim null
  const hist = [];
  const cam = { x: -30, y: 0, h: 14, pitch: 0.6, F: 800 }, menuCam = { x: 0, y: 0, h: 2, pitch: 0, yaw: 0, F: 800, fx: 0, fy: 0 };

  function resize() {
    const r = Math.min(window.devicePixelRatio || 1, 1.5);
    VW = window.innerWidth; VH = window.innerHeight;
    // K: yozuv va belgilar o'lchami, 1280x720 da 1, 1920x1080 da 1,5
    const wide = VW >= 900 && VW / VH > 1.15, root = document.documentElement;
    K = wide ? clamp(Math.min(VW / 1280, VH / 720), 0.7, 3) : 1;
    root.style.setProperty('--k', K.toFixed(3)); root.classList.toggle('keng', wide);
    cv.width = Math.round(VW * r); cv.height = Math.round(VH * r);
    g.setTransform(r, 0, 0, r, 0, 0);
    // 3D tasvir 1920x1080 dagidan ko'p nuqta chizmaydi: kuchsiz videokartada ham ravon qoladi
    sahna.resize(VW, VH, Math.min(window.devicePixelRatio || 1, Math.max(0.5, Math.sqrt(2.1e6 / Math.max(1, VW * VH)))));
  }
  window.addEventListener('resize', resize); resize();

  /* ---------- Kamera ---------- */

  let cs = 1, sn = 0, yc = 1, ys = 0, yuz = 0; // yuz: yakkama-yakka payt kamera yaqinroq va tikroq, oyoq bilan to'p ko'rinadi
  function toCam(x, y, z) {
    const ex = x - cam.x, ey = y - cam.y, dx = ex * yc + ey * ys, dz = z - cam.h; // yc, ys: kamera yon tomonga burilgan bo'lsa (kuzatuv)
    return [ey * yc - ex * ys, dx * sn + dz * cs, dx * cs - dz * sn];
  }
  const NEAR = 0.7;
  const scr = (c) => [VW / 2 + (cam.F * c[0]) / c[2], VH / 2 - (cam.F * c[1]) / c[2]];
  function proj(x, y, z) {
    const c = toCam(x, y, z);
    if (c[2] < NEAR) return null;
    const p = scr(c);
    return { X: p[0], Y: p[1], s: cam.F / c[2], d: c[2] };
  }
  function ground(X, Y) {
    const a = (X - VW / 2) / cam.F, b = (VH / 2 - Y) / cam.F, k = sn - b * cs;
    if (k < 0.02) return null;
    const h = cam.h, dx = (h * (cs + b * sn)) / k;
    const depth = dx * cs + h * sn;
    return { x: cam.x + dx, y: cam.y + a * depth };
  }
  // Sichqoncha darvozaning o'zini ko'rsatsa, mo'ljal darvoza tekisligidagi nuqta bo'ladi: qaysi burchak, qancha balandlik
  function aimPt(X, Y) {
    const q = ground(X, Y), b = (VH / 2 - Y) / cam.F, dx = L - cam.x, dz = (dx * (b * cs - sn)) / (cs + b * sn), z = cam.h + dz, y = cam.y + ((X - VW / 2) / cam.F) * (dx * cs - dz * sn);
    if (dx < 2 || z < 0 || z > S.GH + 1.2 || Math.abs(y) > S.GW + 1) return q;
    const u = m.P[m.u], k = q && q.x < L + 30 ? q : { x: L + 0.5, y }; return u ? { x: k.x, y: k.y, gy: y, gz: z } : q;
  }
  // Yerdagi belgilar 3D da chiziladi, shuning uchun futbolchilar ortida qoladi. lw ekrandagi nuqtada berilgan
  const Z0 = 0.045, wide3 = (x, y, lw) => (0.62 * lw * K * Math.max(NEAR, toCam(x, y, 0)[2])) / cam.F;
  function poly(pts, fill, stroke, lw) {
    if (fill) { const c = parse(fill); for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) marks.v(p[0], p[1], Z0, c); }
    if (stroke) pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; seg(p[0], p[1], 0, q[0], q[1], 0, stroke, lw); });
  }
  function seg(x0, y0, z0, x1, y1, z1, color, lw, al) {
    const c = parse(color), n = hyp(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / n, ny = (x1 - x0) / n, a = wide3(x0, y0, lw), b = wide3(x1, y1, lw), o = al === undefined ? c[3] : al;
    marks.v(x0 + nx * a, y0 + ny * a, Z0, c, o); marks.v(x0 - nx * a, y0 - ny * a, Z0, c, o); marks.v(x1 + nx * b, y1 + ny * b, Z0, c, o);
    marks.v(x0 - nx * a, y0 - ny * a, Z0, c, o); marks.v(x1 - nx * b, y1 - ny * b, Z0, c, o); marks.v(x1 + nx * b, y1 + ny * b, Z0, c, o);
  }
  function disc(x, y, r, fill, stroke, lw, from, to) {
    const n = 44, a0 = from || 0, a1 = to === undefined ? Math.PI * 2 : to, w = stroke ? wide3(x, y, lw) : 0, f = fill && parse(fill), s = stroke && parse(stroke);
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), v = (q, k, c) => marks.v(x + (q ? cb : ca) * k, y + (q ? sb : sa) * k, Z0, c);
      if (f) { marks.v(x, y, Z0, f); v(0, r, f); v(1, r, f); }
      if (s) { v(0, r - w, s); v(0, r + w, s); v(1, r + w, s); v(0, r - w, s); v(1, r + w, s); v(1, r - w, s); }
    }
  }

  // Kuzatuv kamerasi: yon tomondan, butun maydon ko'rinadi. V bosilsa, to'pga yaqin
  function kuzKamera(dt) {
    const b = m.b, y = camMode === 1, r = Math.min(1, dt * 2.5), ey = W + (y ? 5 : 10.5), h = y ? 9 : 17;
    cam.x += (b.x * (y ? 0.95 : 0.2) - cam.x) * r; cam.y += (ey - cam.y) * r; cam.h += (h - cam.h) * r; cam.pitch += (Math.atan2(h, ey - (y ? b.y * 0.5 : -1.5)) - cam.pitch) * r;
    cam.F = VH * 0.98; cam.yaw = Math.PI / 2; cam.fx = cam.x; cam.fy = 0; yc = 0; ys = -1; cs = Math.cos(cam.pitch); sn = Math.sin(cam.pitch);
  }
  function camera(dt) {
    if (tom) { kuzKamera(dt); return; }
    const b = m.mg && m.mg.tur === 'sprint' ? m.P[m.u] : m.b, u = m.u >= 0 ? m.P[m.u] : null;
    let tx, ty, th, tp;
    const aspect = VW / VH;
    cam.F = VH * (aspect > 1.3 ? 0.98 : 0.8);
    const wide = VW / 2 / cam.F;
    if (!u) { tx = -L - 9; ty = b.y * 0.15; th = 12; tp = 0.5; }
    else {
      const sep = Math.abs(u.y - b.y), hi = camMode === 1, qo = m.P[b.owner], qr = b.owner === m.u ? S.nearestOpp(m, u.x, u.y, 0, true).d : qo && qo.team === 1 && qo.role !== 'dv' ? hyp(qo.x - u.x, qo.y - u.y) + 0.8 : 9;
      yuz += ((m.o.kocha && !hi && m.phase === 'play' && qr < (yuz > 0.3 ? 4 : 3) ? 1 : 0) - yuz) * Math.min(1, dt * 2.4);
      const k = 0.18 + 0.34 * clamp((sep - 7) / 10, 0, 1);
      ty = u.y + (b.y - u.y) * k;
      const half = Math.max(Math.abs(u.y - ty), Math.abs(b.y - ty)) + 1.8;
      const dist = Math.max(hi ? 15 : 10.5 - 2.3 * yuz, half / wide / 0.9);
      const back = clamp((u.x - b.x) / 14, 0, 1.4);
      tx = Math.min(u.x - dist, b.x - (hi ? 9 : 6.5));
      th = (hi ? 17 : 6.4 - 0.3 * yuz) + back * (hi ? 2 : 4.2);
      tp = (hi ? 0.8 : 0.37 + 0.055 * yuz) + back * (hi ? 0 : 0.1);
    }
    const r = Math.min(1, dt * (mode === 'match' ? 5 : 2));
    cam.x += (tx - cam.x) * r; cam.y += (ty - cam.y) * r; cam.h += (th - cam.h) * r; cam.pitch += (tp - cam.pitch) * r;
    cs = Math.cos(cam.pitch); sn = Math.sin(cam.pitch);
  }

  // Gol bayrami: kamera urgan odamning oldiga o'tadi, markazga qaytishda ekran bir lahza qorayadi
  const golCam = {}; let golda = false, parda = 0;
  function golKadr(on) { if (golda !== on) { golda = on; $('hud').classList.toggle('bayram', on); } }

  // Menyu ortida: maydon chetidan, odam bo'yi balandlikdan sekin suriladigan kamera
  function lobby() {
    const q = t * 0.05, ex = -13 + 5 * Math.sin(q), ey = -W + 1.6 + 1.2 * Math.sin(q * 0.7), tx = 6 + m.b.x * 0.12, ty = 2 + m.b.y * 0.15, d = hyp(tx - ex, ty - ey);
    Object.assign(menuCam, { x: ex, y: ey, h: 2.5, pitch: Math.atan2(1.4, d), yaw: -Math.atan2(ty - ey, tx - ex), F: VH * 1.05, fx: ex + (tx - ex) * 0.6, fy: ey + (ty - ey) * 0.6 });
    return menuCam;
  }

  /* Karyera menyusi: futbolchingiz maydon chetida kameraga qarab turadi, orqasida o'yin ketadi. qah: { x, f, y, old } kadrdagi joyi (-1..1), yaqinligi, ko'kragi markazdan qancha balandda, kamera yuzi tomondami; null: oddiy menyu.
     U o'yinga qo'shilmaydi: roli 'dv', shuning uchun unga pas berilmaydi va uni hech kim qo'riqlamaydi */
  let qah = null; const kamHarakat = !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, QX = -15.5, QY = -10.2, QA = -2.28, QO = 2.75, qk = { x: 0.5, f: 1.9, y: 0.2, a: 0 };
  function qahQoy() {
    const p = m.P[3], b = m.b, dx = b.x - QX, dy = b.y - QY, d = hyp(dx, dy); p.role = 'dv'; p.x = p.px = QX; p.y = p.py = QY; p.vx = p.vy = p.dx = p.dy = 0; p.fx = Math.cos(QA); p.fy = Math.sin(QA); p.run = false; p.N = 100;
    if (b.owner === 3 || d < 3) { if (b.owner >= 0) { m.P[b.owner].noT = 0.6; b.owner = -1; } b.kicker = b.passTo = -1; b.held = false; b.vx = 9; b.vy = 5; } // to'p kelib qolsa, maydonga qaytadi
  }
  function qahKamera(dt) {
    const r = kamHarakat ? 1 : Math.min(1, dt * 3.4); for (const n of ['x', 'f', 'y']) qk[n] += (qah[n] - qk[n]) * r; qk.a += ((qah.old ? QO : 0) - qk.a) * r;
    const a = QA + 0.1 + qk.a + 0.03 * Math.sin(t * 0.21), D = 4.6, F = VH * qk.f, h = 1.32, yon = Math.atan2(qk.x * VW * 0.5, F), yaw = a + Math.PI - yon;
    Object.assign(menuCam, { x: QX + Math.cos(a) * D, y: QY + Math.sin(a) * D, h, pitch: Math.atan(qk.y / qk.f) - Math.atan((1.4 - h) / D), yaw: -yaw, F, fx: QX + 3, fy: QY + 2 }); return menuCam;
  }

  // Zaxirada: chetdagi skameykadan qaragandek, to'p ortidan sekin buriladigan kamera
  const zax = { x: 0, y: 0 };
  function skameyka(dt) {
    const r = Math.min(1, dt * 2.2); zax.x += (m.b.x - zax.x) * r; zax.y += (m.b.y - zax.y) * r;
    const ex = zax.x * 0.72, ey = -W + 0.7, tx = zax.x, ty = Math.max(-4, zax.y), d = hyp(tx - ex, ty - ey);
    Object.assign(menuCam, { x: ex, y: ey, h: 3.3, pitch: Math.atan2(2.3, d), yaw: -Math.atan2(ty - ey, tx - ex), F: VH * 0.92, fx: tx, fy: ty });
    return menuCam;
  }

  /* ---------- Futbolchi ustidagi belgilar ---------- */

  function player(p, x, y) {
    if (p.i === m.u) {
      const top = proj(x, y, 2.12 + p.vw.z);
      if (top) { const k = clamp(top.s * 0.16, 6 * K, 14 * K); g.fillStyle = C.zar; g.strokeStyle = 'rgba(20,26,43,.7)'; g.lineWidth = 1.5 * K; g.beginPath(); g.moveTo(top.X - k, top.Y - k); g.lineTo(top.X + k, top.Y - k); g.lineTo(top.X, top.Y + k * 0.4); g.closePath(); g.stroke(); g.fill(); }
    }
    if (m.zone && m.zone.kind === 'ushla' && m.zone.man === p.i && opts.zona !== '0' && mode === 'match' && !(kuz && kuz.on)) tag(x, y, 'Sizniki', '#fff');
    if (p.say && m.t - p.sayT < 1.3) bubble(x, y, p.say, p.i === m.u);
  }
  function tag(x, y, txt, col) {
    const a = proj(x, y, 2.05); if (!a) return;
    g.font = '600 14px Bahnschrift, "Segoe UI", sans-serif'; g.textAlign = 'center';
    g.save(); g.translate(a.X, a.Y); g.scale(K, K);
    g.fillStyle = 'rgba(20,26,43,.8)'; const w = g.measureText(txt).width + 14; g.fillRect(-w / 2, -22, w, 20);
    g.fillStyle = col; g.fillText(txt, 0, -7); g.restore();
  }
  function bubble(x, y, txt, me) {
    const a = proj(x, y, 2.2); if (!a) return;
    g.font = '600 17px Bahnschrift, "Segoe UI", sans-serif'; g.textAlign = 'center';
    g.save(); g.translate(a.X, a.Y); g.scale(K, K);
    const w = g.measureText(txt).width + 20, Y = -(me ? 22 : 8);
    g.fillStyle = me ? C.zar : '#fff'; g.beginPath(); g.roundRect(-w / 2, Y - 28, w, 28, 6); g.fill();
    g.beginPath(); g.moveTo(-6, Y - 1); g.lineTo(6, Y - 1); g.lineTo(0, Y + 7); g.fill();
    g.fillStyle = '#1b2033'; g.fillText(txt, 0, Y - 8); g.restore();
  }

  const kuz = window.Kuzatuv ? window.Kuzatuv({ g, seg, disc, proj, K: () => K }) : null;

  // To'p har doim haqiqiy o'lchamida: uzoqda ham odam boshidan katta ko'rinmaydi
  function ballDraw(q, c) {
    sahna.ballAt(q[0], q[1], q[2], m.vw.R);
    // tez to'p ortidan yorug' iz: ko'rinib turgan to'p yo'li, 0,15 soniyalik
    if (m.b.owner < 0 && hyp(m.b.vx, m.b.vy) > 12 && (!trail.length || hyp(trail[trail.length - 1][0] - q[0], trail[trail.length - 1][1] - q[1]) < 2)) trail.push([q[0], q[1], q[2], t]); else trail = trail.slice(1);
    while (trail.length && trail[0][3] < t - 0.15) trail.shift();
    const A = trail.concat([q]), n = A.length;
    for (let i = 1; i < n && n > 3; i++) {
      const a = A[i - 1], b = A[i], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], vx = b[0] - c.x, vy = b[1] - c.y, vz = b[2] - c.h; let sx = ey * vz - ez * vy, sy = ez * vx - ex * vz, sz = ex * vy - ey * vx; const l = Math.hypot(sx, sy, sz); if (l < 1e-5) continue; sx /= l; sy /= l; sz /= l;
      const z = 0.11, w0 = 0.09 * ((i - 1) / n), w1 = 0.09 * (i / n), o0 = 0.4 * ((i - 1) / n) ** 2, o1 = 0.4 * (i / n) ** 2, P = (p, s, w, o) => fx.v(p[0] + sx * s * w, p[1] + sy * s * w, p[2] + z + sz * s * w, IZ, o);
      P(a, 1, w0, o0); P(a, -1, w0, o0); P(b, 1, w1, o1); P(a, -1, w0, o0); P(b, -1, w1, o1); P(b, 1, w1, o1);
    }
  }
  const IZ = [1, 0.86, 0.62, 1];

  /* ---------- O'yinchiga yordamchi belgilar ---------- */

  function guides(x, y) {
    const u = m.P[m.u], z = m.zone, mine = m.b.owner === m.u;
    disc(x, y, 0.6, 'rgba(255,201,77,.07)', 'rgba(12,18,22,.5)', 3.4);
    disc(x, y, 0.6, null, C.zar, 2.2, -Math.PI, -Math.PI + (Math.PI * 2 * u.N) / 100);
    if (m.mg) sinovChiz(m.mg, x, y);
    if (opts.zona !== '0' && !m.mg && !mine && m.phase === 'play' && z.kind !== 'boshtop' && z.kind !== 'qabul') {
      const def = z.kind === 'bosim' || z.kind === 'ushla', c = def ? '238,241,245' : '255,201,77';
      const d = hyp(zoneV.x - x, zoneV.y - y), pulse = 0.5 + 0.5 * Math.sin(t * 4);
      if (z.kind !== 'bosim') disc(zoneV.x, zoneV.y, 2.2, `rgba(${c},${d < 2.6 ? 0.05 : 0.1 + pulse * 0.07})`, `rgba(${c},.8)`, 1.6);
      if (d > 3.2) {
        const ax = (zoneV.x - x) / d, ay = (zoneV.y - y) / d;
        for (let i = 0; i < 3; i++) {
          const q = 1.2 + i * 0.55, k = 0.28;
          poly([[x + ax * (q + 0.35), y + ay * (q + 0.35), 0.03], [x + ax * q - ay * k, y + ay * q + ax * k, 0.03], [x + ax * (q + 0.12), y + ay * (q + 0.12), 0.03], [x + ax * q + ay * k, y + ay * q - ax * k, 0.03]], `rgba(${c},${0.95 - i * 0.25})`);
        }
      }
    }
    if (opts.zona !== '0' && !m.mg && m.phase === 'play') {
      const b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null, pulse = 0.5 + 0.5 * Math.sin(t * 9);
      if (o && o.team === 0 && !mine) {
        // to'p egasidan sizgacha pas yo'li: yashil ochiq, qizil yopiq
        laneV += (S.laneToUser(m) - laneV) * 0.2;
        seg(m.b.x, m.b.y, 0.04, x, y, 0.04, laneV > 0.65 ? '#7fe3a1' : laneV > 0.35 ? C.zar : '#ff7a6b', 3.4, 0.75);
      } else if (z.kind === 'qabul') {
        seg(b.x, b.y, 0.04, zoneV.x, zoneV.y, 0.04, '#7fe3a1', 4);
        disc(zoneV.x, zoneV.y, 0.9 + pulse * 0.35, 'rgba(127,227,161,.35)', '#7fe3a1', 4);
      } else if (z.kind === 'boshtop') disc(zoneV.x, zoneV.y, 0.7 + pulse * 0.2, 'rgba(255,255,255,.18)', '#fff', 3);
    }
    if (m.t - m.scanT < 1.6) {
      for (const p of m.P) {
        if (p.i === m.u || p.role === 'dv') continue;
        if (p.team === 0) {
          const ln = S.lane(m, x, y, p.x, p.y, 0, 10), op = S.nearestOpp(m, p.x, p.y, 0, true).d;
          const col = ln > 0.6 && op > 2.5 ? '#7fe3a1' : ln > 0.35 ? C.zar : '#ff7a6b';
          disc(p.x, p.y, 0.95, null, col, 3); seg(x, y, 0.05, p.x, p.y, 0.05, col, 2);
        } else if (hyp(p.x - x, p.y - y) < 9) disc(p.x, p.y, 0.8, 'rgba(255,110,95,.28)', '#ff7a6b', 2);
      }
    }
    if (mine && opts.zona !== '0' && m.phase !== 'goal') { // himoyachi: qizil halqa tashlanayotganini, yashil o'q og'irligi yo'q (ochiq) tomonni ko'rsatadi
      for (const q of m.P) {
        if (q.team === 0 || q.role === 'dv' || hyp(q.x - u.x, q.y - u.y) > 3.4) continue;
        if (q.hm) { const k = 1 - q.hm.t / q.hm.T; disc(q.x, q.y, 0.62 + 0.7 * Math.max(0, k), null, '#ff7a6b', 4); }
        else if (Math.abs(q.og) > 0.36 && m.o.diff < 2) {
          const n = hyp(q.ox, q.oy) || 1, ax = -q.ox / n, ay = -q.oy / n, o = clamp((Math.abs(q.og) - 0.3) / 0.25, 0, 1);
          for (let i = 0; i < 2; i++) { const d = 0.75 + i * 0.42, w = 0.3; poly([[q.x + ax * (d + 0.34), q.y + ay * (d + 0.34), 0.03], [q.x + ax * d - ay * w, q.y + ay * d + ax * w, 0.03], [q.x + ax * (d + 0.11), q.y + ay * (d + 0.11), 0.03], [q.x + ax * d + ay * w, q.y + ay * d - ax * w, 0.03]], `rgba(127,227,161,${(0.95 - i * 0.3) * o})`); }
        }
      }
    }
    if (m.charge > 0) {
      const p = proj(x, y, 0);
      if (p) { const w = 84 * K, X = p.X - w / 2, Y = p.Y + 18 * K; g.fillStyle = 'rgba(20,26,43,.8)'; g.fillRect(X - 2 * K, Y - 2 * K, w + 4 * K, 12 * K); g.fillStyle = m.charge > 0.93 ? '#ff7a6b' : C.zar; g.fillRect(X, Y, w * m.charge, 8 * K); }
    }
    if (mine && !(m.mg && m.mg.tur !== 'pas')) {
      const a = aimVec(u);
      const q = S.pickMate(m, u, a[0], a[1], a[2]), j = m.o.kocha ? S.devorJoy(u, m.b, a[0], a[1], a[2], q, a[3]) : null;
      if (j) { // devorga pas: to'p taxtadan qayerga qaytishi
        const n = Math.max(1.5, Math.min(4, j.t)), ex = j.x + (j.yon ? a[0] : -a[0]) * n, ey = j.y + (j.yon ? -a[1] : a[1]) * n;
        seg(m.b.x, m.b.y, 0.04, j.x, j.y, 0.04, '#fff', 2.5, 0.55); seg(j.x, j.y, 0.04, ex, ey, 0.04, '#fff', 2.5, 0.28); disc(j.x, j.y, 0.3, 'rgba(255,255,255,.35)', '#fff', 2.5);
      } else if (q) disc(q.x, q.y, 0.75, 'rgba(255,255,255,.14)', '#fff', 2.5);
    }
    const ap = inp.aimOn && mine ? aimPt(mouse.x, mouse.y) : null;
    if (ap && ap.gz !== undefined && u.x > -4) {
      const [e, h] = S.GOALAIM[m.o.diff], c = proj(L, clamp(ap.gy, -e, e), clamp(ap.gz, 0.15, h));
      if (c) { const R = Math.max(9 * K, c.s * 0.17); g.lineWidth = 3 * K; for (const [col, d] of [['rgba(20,26,43,.7)', 1.5 * K], [m.charge > 0.93 ? '#ff7a6b' : C.zar, 0]]) { g.strokeStyle = col; g.beginPath(); g.arc(c.X, c.Y + d, R, 0, 7); g.moveTo(c.X - R * 0.4, c.Y + d); g.lineTo(c.X + R * 0.4, c.Y + d); g.moveTo(c.X, c.Y + d - R * 0.4); g.lineTo(c.X, c.Y + d + R * 0.4); g.stroke(); } }
    } else if (ap) disc(ap.x, ap.y, 0.25, null, 'rgba(255,255,255,.8)', 2);
  }
  // Karyera mashg'uloti: nishon va darvozachalar. Konuslar bilan halqa sahnaning o'zida turadi
  const jihoz = { konus: null, halqa: null };
  function jihozQoy(G) {
    const T = window.THREE;
    if (G && !jihoz.konus) {
      const q = new T.CylinderGeometry(0.03, 0.13, 0.34, 18); q.translate(0, 0.17, 0);
      jihoz.konus = new T.InstancedMesh(q, new T.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.55, emissive: 0x5a1c00 }), 24); jihoz.konus.castShadow = true; jihoz.konus.frustumCulled = false;
      jihoz.halqa = new T.Mesh(new T.TorusGeometry(0.55, 0.035, 10, 48), new T.MeshBasicMaterial({ color: 0xffc94d })); sahna.scene.add(jihoz.konus, jihoz.halqa);
    }
    if (!jihoz.konus) return;
    const P = !G ? [] : G.konus ? G.konus.map((k) => [k.x, k.y]) : G.eshik ? G.eshik.flatMap((e) => [-1.05, 1.05].map((s) => [e.x - e.uy * s, e.y + e.ux * s])) : G.chiziq ? Array.from({ length: 11 }, (_, i) => [G.chiziq, -12.5 + i * 2.5]) : [];
    const M = new T.Matrix4(); P.forEach((p, i) => { M.makeTranslation(p[1], 0, -p[0]); jihoz.konus.setMatrixAt(i, M); }); jihoz.konus.count = P.length; jihoz.konus.instanceMatrix.needsUpdate = true; jihoz.konus.visible = P.length > 0; jihoz.halqa.visible = false;
  }
  function sinovChiz(G, x, y) {
    const pu = 0.5 + 0.5 * Math.sin(t * 6), n = G.n; if (!n) return;
    if (G.tur === 'zarba') { const h = jihoz.halqa; h.visible = G.hol !== 'kut'; h.position.set(n.y, n.z, -(L + 0.02)); h.scale.setScalar(1 + 0.05 * pu); return; }
    if (G.tur === 'pas') {
      const a = n.e;
      G.eshik.forEach((e, i) => { const k = 1.05, on = i === a; seg(e.x + e.uy * k, e.y - e.ux * k, 0.05, e.x - e.uy * k, e.y + e.ux * k, 0.05, on ? C.zar : '#fff', on ? 6 : 2, on ? 1 : 0.4); if (on) disc(m.P[e.i].x, m.P[e.i].y, 0.7 + 0.15 * pu, 'rgba(255,201,77,.16)', C.zar, 3); });
      return;
    }
    if (G.tur === 'himoya') { seg(G.chiziq, -W + 1, 0.04, G.chiziq, W - 1, 0.04, '#ff7a6b', 4, 0.8); return; }
    if (G.tur === 'dribling') { // to'p shu yerdan, shu tomonga o'tadi
      disc(n.x, n.y, 0.42 + 0.06 * pu, 'rgba(255,201,77,.28)', C.zar, 3);
      for (let i = 0; i < 2; i++) { const a = n.x + n.s * (0.6 + i * 0.4), w = 0.24; poly([[a + n.s * 0.3, n.y, 0.03], [a, n.y + w, 0.03], [a + n.s * 0.1, n.y, 0.03], [a, n.y - w, 0.03]], `rgba(255,201,77,${0.9 - i * 0.35})`); }
      return;
    }
    disc(n.x, n.y, 0.95, `rgba(255,201,77,${0.16 + 0.12 * pu})`, C.zar, 4); if (n.kx !== undefined) disc(n.kx, n.ky, 0.6, null, 'rgba(255,255,255,.6)', 2);
    const d = hyp(n.x - x, n.y - y); if (d > 2.4) { const ax = (n.x - x) / d, ay = (n.y - y) / d; for (let i = 0; i < 3; i++) { const q = 1.2 + i * 0.55, k = 0.28; poly([[x + ax * (q + 0.35), y + ay * (q + 0.35), 0.03], [x + ax * q - ay * k, y + ay * q + ax * k, 0.03], [x + ax * (q + 0.12), y + ay * (q + 0.12), 0.03], [x + ax * q + ay * k, y + ay * q - ax * k, 0.03]], `rgba(255,201,77,${0.95 - i * 0.25})`); } }
  }
  const SINOV = {
    zarba: ['Sariq halqaga uring', "Halqani nishonga oling, chap tugmani bosib turing va qo'yib yuboring"],
    pas: ['Sariq darvozachadan pas bering', "Darvozachani nishonga oling, o'ng tugma: pas. Kamida 5 metrdan"],
    dribling: ["To'pni konuslarning sariq tomonidan olib o'ting", "To'p konusga tegsa, bitta ochko ketadi. Ikki tomonga ham yurasiz"],
    himoya: ["Raqibni qizil chiziqdan o'tkazmang", "Probelni bosib turing: o'zi oladi. F: tortib olish. Beshta urinish"],
    sprint: ['Sariq doiralarga yuguring', "Shift: sprint. Oq doira keyingisi, burilishga oldindan tayyorlaning"],
  };
  function aimVec(u) {
    const a = inp.aimOn ? ground(mouse.x, mouse.y) : null;
    if (a) { const dx = a.x - u.x, dy = a.y - u.y, d = hyp(dx, dy); if (d > 0.6) return [dx / d, dy / d, d]; }
    const n = hyp(cur.mx, cur.my);
    return n > 0.2 ? [cur.mx / n, cur.my / n, 10, true] : [u.fx, u.fy, 10, true];
  }

  function radar() {
    if (m.t - m.scanT > 1.6) return;
    const k = 5 * K, w = L * 2 * k, h = W * 2 * k, X = VW - h - 24 * K, Y = VH - w - 24 * K;
    g.fillStyle = 'rgba(20,26,43,.82)'; g.fillRect(X - 6, Y - 6, h + 12, w + 12);
    g.strokeStyle = 'rgba(239,229,205,.5)'; g.lineWidth = 1; g.strokeRect(X, Y, h, w); g.beginPath(); g.moveTo(X, Y + w / 2); g.lineTo(X + h, Y + w / 2); g.stroke();
    const at = (x, y) => [X + (y + W) * k, Y + (L - x) * k];
    for (const p of m.P) { const q = at(p.x, p.y); g.fillStyle = p.i === m.u ? C.zar : p.team ? C.oq : C.biz; g.beginPath(); g.arc(q[0], q[1], (p.i === m.u ? 6 : 4.5) * K, 0, 7); g.fill(); }
    const q = at(m.b.x, m.b.y); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.beginPath(); g.arc(q[0], q[1], 3 * K, 0, 7); g.fill(); g.stroke();
  }

  // Hodisalar chizishdan oldin tanaga va zarralarga yetib boradi, har biri bir marta
  function effects() {
    for (const e of m.ev) {
      if (e.an) continue; e.an = true; harakat.event(m, e);
      const b = m.b, q = m.P[e.i];
      if (e.k === 'kick' && e.v > 9 && e.z < 0.4) { dust.add(e.x, e.y, 0.03, 3 + Math.round(e.v * 0.45), 1.6 + e.v * 0.05, 0x3f8a35, { vx: b.vx * 0.12, vy: b.vy * 0.12, s: 0.02 }); dust.add(e.x, e.y, 0.05, 3, 0.5, 0xb9a888, { s: 0.16, g: 0.3, l: 0.5, a: 0.16, gr: 1.6 }); }
      else if (e.k === 'ustun') { if (e.v > 6) sahna.cheer(1.2); }
      else if (e.k === 'wall' && e.v > 3) dust.add(e.x, e.y, b.z + 0.1, 3 + Math.round(e.v * 0.4), 1.4, 0xffd98a, { s: 0.016, l: 0.35 });
      else if (e.k === 'tackle' && q) { dust.add(q.x + q.fx * 0.6, q.y + q.fy * 0.6, 0.03, 12, 2, 0x3f8a35, { vx: q.fx * 1.4, vy: q.fy * 1.4, s: 0.022 }); dust.add(q.x + q.fx * 0.5, q.y + q.fy * 0.5, 0.05, 5, 0.7, 0x9a8468, { s: 0.2, g: 0.2, l: 0.6, a: 0.2, gr: 1.5 }); }
      else if ((e.k === 'fint' || e.k === 'chiqdi') && q) dust.add(q.x, q.y, 0.03, 6, 1.3, 0x3f8a35, { s: 0.018 });
      else if (e.k === 'adashdi' && q) dust.add(q.x + q.fx * 0.5, q.y + q.fy * 0.5, 0.03, 9, 1.5, 0x3f8a35, { vx: q.vx * 0.3, vy: q.vy * 0.3, s: 0.02 });
      else if (e.k === 'panna' && e.ok) sahna.cheer(1.8);
      else if (e.k === 'uslub') sahna.cheer(0.5 + e.v / 40);
      else if (e.k === 'save') sahna.cheer(0.9);
      else if (e.k === 'goal') sahna.cheer(e.team ? 1 : 3.4);
    }
  }
  function draw(al, dt) {
    const lerp = (a, b) => a + (b - a) * al, b = m.b, lob = mode === 'menyu';
    if (golda && m.phase !== 'goal') { golKadr(false); parda = 1; camera(9); } else { camera(dt); parda = Math.max(0, parda - dt / 0.4); }
    effects();
    g.clearRect(0, 0, VW, VH); marks.begin(); fx.begin(); soya.begin();
    zoneV.x += (m.zone.x - zoneV.x) * Math.min(1, dt * 7); zoneV.y += (m.zone.y - zoneV.y) * Math.min(1, dt * 7);
    const pos = m.P.map((p) => [lerp(p.px, p.x), lerp(p.py, p.y)]), u = m.u;
    harakat.update(m, pos, al);
    // keskin to'xtash va burilishda oyoq ostidan maysa sachraydi
    for (const e of m.vw.iz) dust.add(e.x, e.y, 0.03, 2 + Math.round(e.a * 0.5), 1.1, 0x3f8a35, { vx: e.vx, vy: e.vy, s: 0.016, l: 0.35 }); m.vw.iz.length = 0;
    for (const p of m.P) if (p.vw && p.vw.S > 0.5 && p.vw.sp > 1.2) dust.add(p.x + p.vw.vx * 0.05, p.y + p.vw.vy * 0.05, 0.04, 1, 1.2, 0x3f8a35, { vx: p.vw.vx * 0.3, vy: p.vw.vy * 0.3, s: 0.02, l: 0.4 }); // podkatda maysa sachraydi
    const q = harakat.ball(m, lerp(b.px, b.x), lerp(b.py, b.y), lerp(b.pz, b.z)), gk = lob || m.mg ? null : harakat.kamera(m), c = lob ? (qah ? qahKamera(dt) : lobby()) : gk ? Object.assign(golCam, gk, { F: VH * gk.f }) : m.u < 0 && !tom ? skameyka(dt) : cam;
    if (gk) { golKadr(true); parda = clamp(1 - m.phaseT / 0.28, 0, 1); }
    sahna.odam.update(m); ballDraw(q, c);
    // oyoq, gavda va to'p ostidagi yumshoq soyalar
    for (const p of m.P) { const o = p.vw && p.vw.pose; if (!o) continue; const P = o.P, hz = clamp(P[2] / 0.9, 0.15, 1.2); soya.uz(P[0], P[1], 1.25 + 0.5 * hz, 0.36, 0.42); soya.dog(P[0], P[1], 0.62, 0.42 * clamp(1.5 - P[2] * 0.75, 0, 1)); for (const l of o.legs) soya.dog(l.an[0] + (l.toe[0] - l.an[0]) * 0.4, l.an[1] + (l.toe[1] - l.an[1]) * 0.4, 0.23, 0.8 * clamp(1 - l.an[2] / 0.3, 0, 1)); }
    soya.dog(q[0], q[1], 0.17 + q[2] * 0.12, 0.75 * clamp(1 - q[2] / 1.6, 0, 1)); soya.end();
    // to'r: to'p orqa devoriga yetganda cho'ziladi
    if (Math.abs(b.x) < L + 0.9) netV = [b.vx, b.vy]; else sahna.netHit(b.x, b.y, b.z, netV[0], netV[1]);
    if (!lob && !gk && u >= 0) {
      guides(pos[u][0], pos[u][1]);
      m.P.map((p, i) => i).sort((i, k) => pos[k][0] - pos[i][0]).forEach((i) => player(m.P[i], pos[i][0], pos[i][1]));
      // to'p sizning tanangiz ortida qolsa ham joyi bilinib tursin
      const dx = q[0] - pos[u][0], a = dx > 0.15 && dx < 2.6 && Math.abs(q[1] - pos[u][1]) < 0.42 ? proj(q[0], q[1], q[2] + 0.11) : null;
      if (a) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2 * K; g.beginPath(); g.arc(a.X, a.Y, a.s * 0.14, 0, 7); g.stroke(); }
      if (mode === 'match') radar();
    }
    if (kuz && !kar && !lob && !gk) kuz.chiz(m, pos, dt);
    if (parda > 0 && !lob) { g.fillStyle = `rgba(9,12,20,${parda})`; g.fillRect(0, 0, VW, VH); }
    sahna.render(c, dt, t);
  }

  /* ---------- Boshqaruv ---------- */

  const keys = {}, mouse = { x: 0, y: 0, l: false }, inp = { aimOn: false }, edge = {};
  let cur = { mx: 0, my: 0 }, pad = {};
  const GAME = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'KeyQ', 'KeyE', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'KeyR', 'KeyT'];
  window.addEventListener('keydown', (e) => {
    if (mode === 'match' && GAME.includes(e.code)) e.preventDefault();
    if (e.repeat) { if (e.code === 'Space' && e.target.tagName !== 'TEXTAREA') e.preventDefault(); return; } // bosib turilgan probel tanaffusni yopib yubormasin
    if (e.code === 'Escape' && (mode === 'match' || mode === 'pauza')) { mode === 'match' ? pause() : go(); return; }
    if (mode !== 'match') return;
    if (m.mashq && e.code === 'Enter') { e.preventDefault(); real(); return; }
    if (e.code === 'KeyN' && kuz && !kar) { kuz.on = !kuz.on; return; }
    if (tom && tomTugma(e.code)) return;
    if (m.u < 0) { if (e.code === 'Enter' && kar) { e.preventDefault(); otkaz(); } if (e.code !== 'KeyM' && e.code !== 'KeyV') return; }
    keys[e.code] = true;
    if (e.code === 'KeyJ') { edge.pass = true; inp.aimOn = false; }
    if (e.code === 'KeyK') inp.aimOn = false;
    if (e.code === 'KeyE' || e.code === 'KeyL') edge.through = true;
    if (e.code === 'KeyF') edge.tackle = true;
    if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) edge.osh = true;
    if (e.code === 'KeyQ') edge.scan = true;
    if (e.code === 'KeyV') camMode = 1 - camMode;
    if (e.code === 'KeyM') { ovozDaraja(ovz.daraja ? 0 : ovozOldin); toast(ovz.daraja ? 'Ovoz yoqildi' : "Ovoz o'chirildi"); }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  // tanlangan tugma chizig'i: menyuda Tab bosilsa yonadi, sichqoncha bosilishi bilan o'chadi. Matchda Tab o'yin tugmasi
  window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && mode !== 'match') document.documentElement.classList.add('klav'); }, true);
  window.addEventListener('pointerdown', () => document.documentElement.classList.remove('klav'), true);
  cv.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; inp.aimOn = true; });
  let rDown = false;
  window.addEventListener('mousedown', (e) => { if (mode !== 'match') return; mouse.x = e.clientX; mouse.y = e.clientY; inp.aimOn = true; if (e.button === 0) mouse.l = true; if (e.button === 2) { edge.pass = true; rDown = true; mouse.r = true; } });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
  // ba'zi brauzer va sensorli panellar o'ng bosishni faqat contextmenu sifatida yuboradi
  window.addEventListener('contextmenu', (e) => { if (mode === 'match') { e.preventDefault(); if (!rDown) edge.pass = true; } rDown = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; setTimeout(() => { if (mode === 'match' && !document.hasFocus() && performance.now() - fsT > 800) pause(); }, 150); }); // bir lahzalik blur (to'liq ekran so'rovi) matchni to'xtatmasin

  /* ---------- To'liq ekran ---------- */

  // Brauzer ruxsat bermasa o'yin oynada davom etaveradi, joylashuv oynaga ham moslashadi
  let fsT = -9999;
  $('ekranQator').hidden = !document.fullscreenEnabled;
  function fullscreen() {
    if (opts.ekran === '0' || !document.fullscreenEnabled || document.fullscreenElement) return;
    fsT = performance.now(); // ekran almashayotgandagi blur tanaffusga olib bormasin
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { fsT = -9999; toast("To'liq ekran ochilmadi. F11 ni bosib ko'ring"); });
  }
  // Esc to'liq ekrandan chiqaradi: match ham to'xtab turadi
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && mode === 'match') pause(); });

  function readInput() {
    const k = keys;
    let mx = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), my = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    let sprint = k.ShiftLeft || k.ShiftRight, shield = k.Space, shoot = mouse.l || k.KeyK, fast = k.Tab || k.KeyT, passHold = !!(mouse.r || k.KeyJ);
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((q) => q && q.connected) : null;
    if (gp) {
      const B = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (hyp(ax, ay) > 0.22) { mx = -ay; my = ax; inp.aimOn = false; }
      const hit = (i) => { const n = B(i), r = n && !pad[i]; pad[i] = n; if (r) inp.aimOn = false; return r; };
      if (hit(0)) edge.pass = true; if (hit(3)) edge.through = true; if (hit(2)) edge.tackle = true; if (hit(4)) edge.scan = true; if (hit(5)) edge.osh = true;
      if (hit(9)) pause();
      if (B(1)) { shoot = true; inp.aimOn = false; }
      passHold = passHold || B(0); sprint = sprint || B(7); shield = shield || B(6); fast = fast || B(12);
    }
    cur = { mx, my, sprint, shield, shoot, fast, passHold };
  }

  /* ---------- Ovoz ---------- */

  // Tovushlar ovoz.js da. Balandlik saqlanadi: 0 o'chiq, 1 past, 2 o'rta, 3 baland
  const ovz = Ovoz.chalgich(); let ovozOldin = 2, vzE = 0;
  function ovozDaraja(v) { if (v !== undefined) { if (ovz.daraja) ovozOldin = ovz.daraja; ovz.daraja = v; try { localStorage.setItem('owf5x5o', String(ovz.daraja)); } catch (e) { /* xotira yo'q */ } } return ovz.daraja; }
  try { const v = localStorage.getItem('owf5x5o'); if (v !== null && v !== '') ovz.daraja = +v; } catch (e) { /* xotira yo'q */ }
  ovz.joy(0); // tribuna ovozi birinchi bosishdayoq yasala boshlaydi, karyerada liga korinish() da aytiladi
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, () => ovz.boshla(), true);
  document.addEventListener('visibilitychange', () => (document.hidden ? ovz.toxta() : ovz.davom()));
  const uyda = () => !(kar && kar.soz && kar.soz.uy === false); // tribuna uy jamoasi tarafida
  // maydondagi tovush: uzoqdagisi pastroq, chap va o'ng quloqqa ekrandagi joyiga qarab
  function tovush(nom, v, x, y, p) {
    let pan = 0, lp = 0; if (x !== undefined) { const q = proj(x, y, 0.3), d = hyp(x - cam.x, y - cam.y); v *= 1 / (1 + (d / 26) ** 2); if (d > 9) lp = 15000 / (1 + (d / 22) ** 2); if (q) pan = clamp((q.X / VW) * 2 - 1, -1, 1) * 0.7; }
    ovz.chal(nom, (m.u < 0 ? 0.4 : 1) * v, { pan, p, lp }); // uzoqdagi tovushning yuqori ohanglari ham kamroq yetib keladi
  }
  const whistle = (n) => ovz.hushtak(n);
  function tribuna(dt) { // muxlislar faqat voqeaga ovoz beradi, orasi jim (ovoz.js, kadr)
    const b = m.b, uy = uyda(), jang = !m.mg && !m.mashq && (mode === 'match' || mode === 'pauza'), farq = clamp((m.score[0] - m.score[1]) / 3, -1, 1) * (uy ? 1 : -1), e = b.owner >= 0 ? m.P[b.owner].team : b.kicker >= 0 ? m.P[b.kicker].team : -1, tomon = b.x * (e ? -1 : 1);
    const xavf = mode !== 'match' || e < 0 ? 0 : m.phase === 'goal' ? 0.8 : m.shot ? 1 : clamp((tomon / L - 0.25) / 0.7, 0, 1) * ((e === 0) === uy ? 0.8 : 0.55);
    ovz.kadr(dt, { faol: jang && mode === 'match' && m.phase === 'play', xavf: jang ? xavf : 0, kayf: farq, sekin: slowT > 0 });
  }

  /* ---------- HUD ---------- */

  const fmt = (v, d) => v.toFixed(d === undefined ? 1 : d).replace('.', ',').replace('-', '−');
  const TASK = { joy: "Bo'sh joyni oling", qarshi: 'Qarshi hujum! Oldinga', bosim: 'Bosim qiling', ushla: 'Raqibingizni ushlang', qopla: 'Sherigingizning ortini yoping', boshtop: "To'pga birinchi yeting", qabul: 'Pas sizga kelyapti' };
  const HINT = { joy: "Keskin burilish qo'riqchini ortda qoldiradi", qarshi: 'E: "orqaga tashla!"', bosim: "Probelni bosib turing: o'zi oladi. F: tortib olish, sprintda podkat", ushla: "Probelni bosib turing: ushlaydi, to'p kelsa o'zi oladi", qopla: "Raqib uni aldab o'tsa, oldiga siz chiqasiz", boshtop: "Probelni bosib turing: to'pga o'zi yuguradi", qabul: "Yashil doira: to'p shu yerga keladi" };
  const AVTO = { bosim: "Yaqinlashyapti, payti kelganda o'zi tortib oladi", ushla: "Probel ishlayapti: to'p kelsa, o'zi olishga harakat qiladi", qopla: "Probel ishlayapti: raqib o'tib ketsa, oldiga o'zi chiqadi", boshtop: "Probel ishlayapti: to'pga o'zi yuguryapti" };
  const DRILL = [
    ['Sariq doiraga yuguring', "W A S D. Chiziq qizil: raqib pas yo'lini to'syapti"],
    ["Chiziq yashil: siz ochiqsiz", "To'p so'rash: sichqonchaning o'ng tugmasini bosing"],
    ['Pas sizga kelyapti', "Yashil doira: to'p shu yerga keladi"],
    ['Sherikka pas bering', "Sichqonchani unga qarating va o'ng tugmasini bosing"],
    ['Darvozaga zarba bering', "Darvozani nishonga oling, sichqonchaning chap tugmasini bosib turing va qo'yib yuboring"],
    ['Raqibni taglik bilan aldang', "Probelni bosib turing: to'pni o'zi chapga-o'ngga suradi, raqib og'adi"],
    ['Ochiq tomonga chiqing', "Raqib og'di (yashil o'q): Probelni qo'yib yuborib, W ni bosing"],
  ], TARTIB = [0, 1, 2, 5, 6, 3, 4];
  // To'p sizda: eng yaqin raqib nima qilayotganiga qarab maslahat
  function topMaslahat(u) {
    const o = S.nearestOpp(m, u.x, u.y, 0, true), q = o.p, old = q && o.d < 3.2 && !q.fool && q.stun <= 0 && (q.x - u.x) > -0.8, tm = q && q.oy > 0;
    if (m.yopiq && cur.shield && !(old && q.hm)) return ['yopyapti', "To'pni tana bilan yopyapsiz", "Probelni qo'yib yuborib yuguring yoki qayta bosib, raqibni aldang"];
    if (old && q.hm) return ['tashlandi' + (u.sb && cur.shield ? 1 : 0), 'Raqib tashlandi!', `${u.sb && cur.shield ? "Probelni qo'yib yuboring" : "To'pni yonga oling"}. F: oyoq orasidan, R: ustidan`];
    const yon = hyp(cur.mx || 0, cur.my || 0) > 0.2;
    if (u.sb && old && Math.abs(q.og) > 0.36) return ['ogdi' + (tm ? 1 : 0) + (cur.shield ? (yon ? 'a' : 'b') : 'c'), `Raqib ${tm ? "o'ngga" : 'chapga'} og'di!`, !cur.shield ? 'Hozir W ni bosing: ochiq tomonga chiqasiz' : yon ? "Hozir Probelni qo'yib yuboring" : "Probelni qo'yib yuborib, W ni bosing"];
    if (u.sb) return ['taglik', "To'p taglik ostida", "O'zi chapga-o'ngga suradi. Raqib og'ishini kuting"];
    if (old) return ['yuzma', 'Qarshingizda raqib', "Probelni bosib turing: uni o'zi aldaydi. F: fint, R: ustidan oshirish"];
    return null;
  }
  let taskTxt = '', taskT = 0;
  function toast(text, v) {
    const li = document.createElement('li');
    li.textContent = v === undefined ? text : `${text} ${v > 0 ? '+' : ''}${fmt(v)}`;
    if (v !== undefined) li.className = v > 0 ? 'plus' : 'minus';
    $('xabar').prepend(li);
    while ($('xabar').children.length > 4) $('xabar').lastChild.remove();
    setTimeout(() => { li.style.opacity = 0; }, 2600); setTimeout(() => li.remove(), 3100);
  }
  let uslubT = 0;
  function uslubKor(e) { // yig'ilayotgan uslub ochkosi: jamoa gol ursa hisobga o'tadi, gol yesa kuyadi
    $('uNom').textContent = `${e.text} +${e.v}`; $('uPot').textContent = m.kc.pot; $('uX').textContent = e.x > 1 ? '×' + fmt(e.x, e.x % 1 ? 1 : 0) : '';
    const q = $('uslub'); q.hidden = false; q.classList.remove('yangi'); void q.offsetWidth; q.classList.add('yangi'); uslubT = 2.4; ovz.chal('uslub', 0.6); ovz.olomon('qars', 0.4 + Math.min(0.5, e.v / 80));
  }
  let bigGoal = false;
  function big(txt, sec) { bigGoal = m.phase === 'goal'; $('katta').classList.toggle('golda', bigGoal); $('katta').textContent = txt; $('katta').hidden = false; bigT = sec; }

  // Zaxirada o'tirganda: hisob va vaqt ko'rinadi, o'yinchi ko'rsatkichlari yo'q
  function hudZax(dt) {
    $('g0').textContent = m.score[0]; $('g1').textContent = m.score[1]; const left = Math.max(0, m.o.half * m.half - m.clock);
    $('vaqt').textContent = `${m.half}-b ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    if (bigT > 0 && ((bigT -= dt) <= 0 || (bigGoal && m.phase !== 'goal'))) { bigT = 0; $('katta').hidden = true; }
    if (tom) { const z = tom.tur ? "To'xtatilgan. →: bir qadam" : `Tezlik ×${fmt(tom.tez, tom.tez % 1 ? 1 : 0)}`; if (taskTxt !== z) { taskTxt = z; $('vazifa').textContent = z; const s = document.createElement('small'); s.textContent = "Probel: to'xtatish. 1, 2, 3: tezlik. B: aqlni almashtirish. Enter: keyingi match. V: kamera. N: yozuvlar. Esc: chiqish"; $('vazifa').append(s); $('vazifa').hidden = false; } return; }
    if (taskTxt !== 'zaxira') {
      taskTxt = 'zaxira'; const s = document.createElement('small'); s.textContent = "Enter: o'sha paytgacha o'tkazib yuborish";
      $('vazifa').textContent = kar && kar.soz.tushish < m.o.half ? "Zaxiradasiz. Birinchi bo'lim o'rtasida tushasiz" : "Zaxiradasiz. Ikkinchi bo'limda tushasiz"; $('vazifa').append(s); $('vazifa').hidden = false;
    }
  }
  function hud(dt) {
    if (m.u < 0) { hudZax(dt); return; }
    const u = m.P[m.u], left = Math.max(0, m.o.half * m.half - m.clock);
    $('g0').textContent = m.score[0]; $('g1').textContent = m.score[1];
    const ol = m.oltin ? Math.max(0, m.o.half * 2 + 90 - m.clock) : left;
    $('vaqt').textContent = `${m.oltin ? 'Oltin' : m.half + '-b'} ${Math.floor(ol / 60)}:${String(Math.floor(ol % 60)).padStart(2, '0')}`;
    $('nafas').style.transform = `scaleX(${u.N / 100})`; $('zaxira').style.transform = `scaleX(${u.Z / 100})`;
    $('rey').textContent = fmt(m.us.rating);
    $('tez').hidden = !ff;
    if (uslubT > 0 && (uslubT -= dt) <= 0) $('uNom').textContent = '';
    if (bigT > 0 && ((bigT -= dt) <= 0 || (bigGoal && m.phase !== 'goal'))) { bigT = 0; $('katta').hidden = true; }
    let k = m.b.owner === m.u ? 'top' : m.b.owner < 0 && m.b.passTo === m.u ? 'qabul' : m.zone.qop ? 'qopla' : m.zone.kind, a, b;
    if (m.mg) {
      const G = m.mg, s = Math.max(0, Math.ceil(G.T - G.t)); k = 'sinov' + G.tur; [a, b] = SINOV[G.tur];
      $('mashq').textContent = G.t < 0 ? `${G.nom}. Boshlanishiga ${Math.ceil(-G.t)}` : G.tur === 'himoya' ? `${G.nom}. ${Math.min(5, G.navbat + 1)}/5, ochko ${G.ochko}` : `${G.nom}. ${s} soniya, ochko ${G.ochko}`;
    } else if (m.mashq) { k = 'mashq' + m.mashq.step; [a, b] = DRILL[m.mashq.step]; $('mashq').textContent = `Mashq ${TARTIB.indexOf(m.mashq.step) + 1}/7. Enter: o'tkazib yuborish`; }
    else if (k === 'top') { a = "To'p sizda"; b = "Chap tugma: zarba. O'ng tugma: pas, bosib tursangiz baland. F: fint"; if (m.charge > 0.93) { k = 'ortiq'; b = "Kuch ortiqcha: to'p darvoza tepasidan ketishi mumkin"; } else if (m.charge > 0.12) { k = 'kuch'; b = "Qo'yib yuboring: zarba. F: soxta zarba"; } else { const q = topMaslahat(u); if (q) [k, a, b] = q; } }
    else if (k === 'qabul' && m.b.vz > 1.5 + m.b.z * 0.2) { k = 'havo'; a = "To'p havodan kelyapti"; b = "Zarba yoki pas tugmasi: bosh bilan. Bosmasangiz, ko'krakda oladi"; }
    else {
      a = TASK[k] || ''; b = HINT[k] || '';
      if (m.auto && AVTO[k]) { b = AVTO[k]; k += 'A'; }
      if ((k === 'joy' || k === 'qarshi') && m.b.owner >= 0) {
        const o = m.P[m.b.owner];
        if (S.isOpen(m)) { a = "Ochiqsiz: to'p so'rang"; b = "Sichqonchaning o'ng tugmasini bosing"; k = 'ochiq'; }
        if (m.req && o.team === 0 && m.t - m.req.t < S.sorovT(m)) { a = "So'rovingiz eshitildi"; b = "Chiziq yashil bo'lishi bilan pas keladi"; k = 'soradi'; }
      }
    }
    taskT += dt;
    if (k === 'qabul' && taskTxt === 'havo') k = 'havo'; // to'p tushayotganda ham yozuv turadi
    if (k !== taskTxt && (taskT > 0.35 || k === 'qabul' || k === 'top' || k === 'havo' || k === 'kuch' || k.startsWith('tashlandi') || k.startsWith('ogdi'))) {
      taskTxt = k; taskT = 0;
      $('vazifa').textContent = a; $('vazifa').hidden = !a;
      if (b) { const s = document.createElement('small'); s.textContent = b; $('vazifa').append(s); }
    }
  }

  function events() {
    effects();
    for (const e of m.ev) {
      if (mode === 'menyu') continue;
      const q = m.P[e.i], b = m.b, X = q ? q.x : b.x, Y = q ? q.y : b.y;
      if (e.k === 'kick' && e.i === m.u && kar && kar.soz && m.shot && m.shot.by === m.u && m.t - m.shot.t < 0.1) kar.soz.kuch = Math.max(kar.soz.kuch || 0, e.v); // eng kuchli zarbangiz, m/s
      if (e.k === 'kick') e.z > 1.2 ? tovush('osma', 0.9, e.x, e.y) : e.v > 14 ? tovush('zarba', Math.min(1.25, 0.55 + (e.v - 14) * 0.045), e.x, e.y, 1.06 - e.v * 0.004) : tovush('pas', 0.45 + e.v * 0.045, e.x, e.y);
      else if (e.k === 'touch') tovush('teg', 0.6, X, Y);
      else if (e.k === 'ustun') { if (e.v > 3) tovush('ustun', Math.min(1.3, e.v * 0.08), e.x, e.y); if (e.v > 6) { toast("Ustunga tegdi!"); ovz.olomon('uh', 1); } }
      else if (e.k === 'tegdi') tovush('kokrak', Math.min(1.4, 0.35 + (e.v || 5) * 0.06), X, Y); // tanaga qanchalik qattiq urilsa, shunchalik baland
      else if (e.k === 'qabul') { if (e.z > 0.75) tovush('kokrak', 0.9, X, Y); else tovush('teg', 1.1, X, Y); } // ko'krakda yoki oyoqda to'xtatdi
      else if (e.k === 'wall') { tovush('devor', Math.min(1.1, e.v * 0.06), e.x, e.y); if (e.v > 7 && Math.abs(e.x) > L - 1 && Math.abs(e.y) < 4.5) ovz.olomon('uh', 0.6); } // zarba darvoza yonidan o'tdi
      else if (e.k === 'tackle') { if (e.f === 'podkat') tovush('podkat', 1.1, X, Y); else tovush(e.f === 'yelka' ? 'tana' : 'oyoq', 0.8, X, Y); }
      else if (e.k === 'yiqildi') tovush('tana', 1.1, X, Y);
      else if (e.k === 'fint' || e.k === 'chiqdi') tovush('oyoq', 0.7, X, Y);
      else if (e.k === 'taglik') { if (e.l > 0.16) tovush('teg', 0.4, X, Y); }
      else if (e.k === 'hamla') { if (m.b.owner === m.u) tovush('oyoq', 0.8, X, Y); }
      else if (e.k === 'panna') { if (e.ok) ovz.olomon('yey', 0.8); if (e.i === m.u && e.ok) slowT = Math.max(slowT, 0.4); }
      else if (e.k === 'uslub') uslubKor(e);
      else if (e.k === 'sinov') { if (e.matn) big(e.matn, 0.9); ovz.chal(e.ok ? 'qadam' : 'xato', 0.8); }
      else if (e.k === 'bank') { toast(`Uslub ochkosi hisobga o'tdi: ${e.v}`); $('uslub').hidden = true; }
      else if (e.k === 'kuydi') { toast(`Gol yedik: ${e.v} uslub ochkosi kuydi`); $('uslub').hidden = true; }
      else if (e.k === 'save') { tovush('qolqop', 1.1, X, Y); ovz.olomon((e.team === 0) === uyda() ? 'chapak' : 'uh', 0.8); if (e.team === 0) big('Seyv!', 0.8); }
      else if (e.k === 'sizga') { ovz.chal('sizga', 0.55); if (m.o.diff === 0 && slowT <= 0) slowT = 0.5; }
      else if (e.k === 'raqibda') toast("To'p raqibda, avval qaytarib oling");
      else if (e.k === 'qadam') ovz.chal('qadam', 0.8);
      else if (e.k === 'rate') { if (!e.text.startsWith('Uslub')) toast(e.text, e.v); }
      else if (e.k === 'mine') { if (m.t - m.scanT < 2.2 && m.o.diff < 2) slowT = 0.7; }
      else if (e.k === 'oxirgi') { if (m.u >= 0) toast("Vaqt tugadi. Shu hujum oxirigacha o'ynaladi"); }
      else if (e.k === 'oltin') { big('Oltin gol!', 1.8); whistle(2); toast("Durang: keyingi gol g'olibni aniqlaydi"); }
      else if (e.k === 'goal') {
        tovush('tor', 1.3, b.x, b.y); ovz.chal('hushtakU', 0.45, { t: 0.7 });
        if (!m.mashq) { const uy = (e.team === 0) === uyda(); if (!uy) ovz.olomon('oh', 0.9); ovz.olomon('gol', uy ? 1 : 0.32); if (uy) ovz.olomon('chapak', 0.8); }
        big(e.team ? 'Gol yedik' : m.u >= 0 && e.by === m.u ? 'GOL! Siz urdingiz' : m.u >= 0 && e.assist === m.u ? 'GOL! Sizning pasingizdan' : 'GOL!', 2.1);
      }
    }
    const b = m.b; if (vzE < -1.3 && b.vz > vzE + 1.2 && b.z < 0.5 && b.owner < 0 && mode === 'match') tovush('sakra', Math.min(1, -vzE * 0.16), b.x, b.y); vzE = b.vz; // to'p yerga urildi
    m.ev.length = 0;
  }

  /* ---------- Sikl ---------- */

  function farBall() {
    const u = m.P[m.u], b = m.b, d = hyp(b.x - u.x, b.y - u.y);
    if (m.mg) return false;
    if (m.phase === 'goal') return true;
    return d > (ff ? 10 : 12) && b.owner !== m.u && b.passTo !== m.u && m.zone.kind !== 'bosim';
  }

  function frame(now) {
    requestAnimationFrame(frame);
    rawDt = Math.min(1, (now - last) / 1000 || 0); last = now;
    const dt = Math.min(0.05, rawDt);
    if (m) { if (mode === 'match' || mode === 'menyu') sahna.watch(rawDt); tick(dt); }
  }
  function tick(dt) {
    t += dt;
    let al = 1;
    if (mode === 'match' || mode === 'menyu') {
      let k = 1;
      if (mode === 'match') {
        readInput();
        ff = !tom && (m.u < 0 || (!!cur.fast && farBall()));
        if (tom) { k = tom.tur ? 0 : tom.tez; slowT = 0; }
        else if (m.u < 0) k = 4; // zaxirada: o'yin tez ko'rsatiladi
        else if (ff) { k = 3; ffTime += dt; }
        if (slowT > 0) { slowT -= dt; k = 0.45; }
        realTime += rawDt || dt; frames++;
      }
      acc += dt * k;
      let n = 0;
      while (acc >= DT && n++ < 14) {
        acc -= DT;
        S.step(m, mode === 'match' ? Object.assign({ pass: edge.pass, through: edge.through, tackle: edge.tackle, osh: edge.osh, scan: edge.scan, aim: inp.aimOn ? aimPt(mouse.x, mouse.y) : null }, cur) : null);
        edge.pass = edge.through = edge.tackle = edge.osh = edge.scan = false;
        if (qah && mode === 'menyu') qahQoy();
        if (kuz && !kar && mode === 'match') kuz.qadam(m);
      }
      if (n >= 14) acc = 0;
      al = clamp(acc / DT, 0, 1);
      if (mode === 'match') {
        if (m.u < 0 && kar && (m.phase === 'half' || (m.phase === 'play' && m.clock >= kar.soz.tushish))) { events(); chaqir(); }
        else if (m.phase === 'half') { events(); halftime(); }
        else if (m.phase === 'end') { events(); if (m.mg) sinovTugat(false); else if (m.mashq) real(); else finish(); }
      } else if (m.phase === 'end') attract();
    }
    draw(al, dt);
    events(); tribuna(dt);
    if (mode === 'match') hud(dt);
  }

  /* ---------- Ekranlar ---------- */

  function show(id) { for (const k of ['bosh', 'tanaffus', 'yakun', 'karyera']) if ($(k)) $(k).hidden = k !== id; $('hud').hidden = !!id && id !== 'tanaffus'; if (id === 'tanaffus') ovozBelgi(); if (id) $(id).scrollTop = 0; }
  function attract() { m = S.createMatch({ seed: (Math.random() * 1e9) | 0, user: false, auto: true, half: 600, tabiiy: true, kocha: true }); }
  function start() {
    let seen = drilled;
    try { seen = seen || !!localStorage.getItem('owf5x5k'); } catch (e) { /* xotira yo'q */ }
    if (seen) real(); else mashq();
  }
  function mashq() { begin(true); }
  // Aqlni kuzatish. Bir xil urug': aql almashtirilsa, o'sha match boshidan boshlanadi, farqini ko'rsa bo'ladi
  function tomosha(seed, kim) { tom = { seed, kim, tez: tom ? tom.tez : 1, tur: false }; const p = cam.yaw; begin(false); kuz.on = true; if (!p) camera(9); }
  function tomTugma(k) {
    if (k === 'Space') tom.tur = !tom.tur; else if (k === 'ArrowRight') { tom.tur = true; acc += 5 * DT; } else if (/^Digit[123]$/.test(k)) { tom.tez = [0.5, 1, 2][k[5] - 1]; tom.tur = false; }
    else if (k === 'KeyB') tomosha(tom.seed, tom.kim ? '' : 'yangi'); else if (k === 'Enter') tomosha(tom.seed + 1, tom.kim); else return false;
    return true;
  }
  function tomYop() { tom = null; kuz.on = false; yc = 1; ys = 0; cam.yaw = 0; delete cam.fx; delete cam.fy; cam.x = -L - 9; cam.y = 0; mode = 'menyu'; attract(); sahna.yangiMatch(); show('bosh'); }
  function real() {
    drilled = true;
    try { localStorage.setItem('owf5x5k', '1'); } catch (e) { /* xotira yo'q */ }
    if (kar && kar.mashq) { karYop(null); return; }
    const after = m && m.mashq; begin(false);
    if (after) big('Endi haqiqiy match', 1.4);
  }
  function begin(drill) {
    ovz.boshla(); ovz.joy(kar && kar.soz ? kar.soz.kor || 0 : sahna.korN || 0); vzE = 0;
    for (const k in keys) keys[k] = false;
    mouse.l = false; edge.pass = edge.through = edge.tackle = edge.osh = edge.scan = false; bigT = 0; uslubT = 0; $('uslub').hidden = true;
    const q = kar && kar.soz, sn = kar && kar.sinov; if (kar) kar.kirdi = q && q.tushish ? -1 : 0;
    m = S.createMatch(Object.assign({ tabiiy: true, kocha: true, mashq: drill, seed: (Math.random() * 1e9) | 0, role: opts.role, rel: +opts.rel, energy: +opts.energy, diff: +opts.diff, half: +opts.half, aql: kuz && !kar ? window.Aql.tanla(tom ? tom.kim : opts.aql) : undefined }, tom ? { user: false, auto: true, seed: tom.seed, half: 120 } : q && !drill ? { seed: q.seed, rd: q.rd, rey: 1, oltin: q.oltin, uslub: q.uslub ? [null, q.uslub] : undefined, vazifa: q.vazifa, user: !q.tushish && q.slot !== 2, kon: q.tushish || !q.kon ? q.kon : q.kon.map((k, i) => (i === q.slot ? q.sizK : k)), usul: q.usul } : sn ? { rd: 1, kon: sn.kon, usul: sn.usul, sinov: window.Sinovlar, tur: sn.tur } : null));
    if (q && !drill && !q.tushish && m.u < 0) S.almashtir(m, q.slot, m.o.energy, q.sizK, q.usul); // chap qanot: sim.js boshidan faqat o'ng qanot va markazni beradi
    jihozQoy(m.mg); if (kar) { const z = q || sn; if (z && z.kor !== undefined) sahna.kor(z.kor); sahna.raqib(q && q.forma || null, kiyim && kiyim.forma, kiyim && kiyim.ism); document.documentElement.style.setProperty('--raqib', q && q.forma ? q.forma.belgi : '#d3283f'); }
    if (q) { $('hisob').querySelector('.biz').textContent = q.nom[0]; $('hisob').querySelector('.ular').textContent = q.nom[1]; }
    if (kuz && !kar) kuz.yangi(`Aql: ${(tom ? tom.kim : opts.aql) ? 'yangi' : 'hozirgi'}${tom ? `, ${tom.seed}-match` : ''}`, tom ? '' : 'N: yopish.');
    zoneV = { x: m.zone.x, y: m.zone.y }; trail = []; acc = 0; slowT = 0; ffTime = 0; realTime = 0; frames = 0; sahna.yangiMatch(); laneV = 1; answers = {}; taskTxt = ''; taskT = 1; $('vazifa').hidden = true; if (!drill) streak++;
    $('mashq').hidden = !drill && !sn; $('hisob').hidden = drill || !!sn; $('holat').hidden = drill || !!sn || m.u < 0;
    $('xabar').textContent = ''; $('izoh').value = ''; $('katta').hidden = true;
    mode = 'match'; show(null); whistle(1);
    if (!drill && !sn && m.u >= 0) toast('Topshiriq: ' + m.task.text);
    if (document.activeElement) document.activeElement.blur();
  }
  /* ---------- Karyera matchi ---------- */

  // Zaxiradan tushish payti: match to'xtaydi, maydonga o'zingiz tugma bosib chiqasiz
  function chaqir() {
    mode = 'pauza'; const ikki = m.phase === 'half', p = kar.soz.slot; if (ikki) whistle(2);
    $('tSarlavha').textContent = 'Murabbiy sizni chaqirdi'; $('tHisob').textContent = m.score.join(':');
    $('tMatn').textContent = `${ikki ? "Ikkinchi bo'limda" : 'Hozir'} ${kar.soz.almash} o'rniga tushasiz. Topshiriq: ${m.task.text}.`;
    $('davom').textContent = 'Maydonga chiqish'; $('chiqish').textContent = 'Matchdan ketish'; kar.slot = p; show('tanaffus'); $('davom').focus();
  }
  function kir() { S.almashtir(m, kar.slot, m.o.energy, kar.soz.sizK, kar.soz.usul); camera(0.3); camera(0.3); kar.kirdi = m.clock; taskTxt = ''; taskT = 1; $('holat').hidden = false; toast('Topshiriq: ' + m.task.text); ovz.olomon('chapak', 0.25 + 0.75 * clamp(kar.soz.obro === undefined ? 0.4 : kar.soz.obro, 0, 1)); } // tribuna sizni qanchalik bilsa, shuncha qarsak
  function otkaz() { let n = 0; while (n++ < 2e4 && m.phase !== 'half' && !(m.phase === 'play' && m.clock >= kar.soz.tushish)) { S.step(m, null); m.ev.length = 0; } sahna.yangiMatch(); acc = 0; }
  function tugash() { const f = (m.score[0] - m.score[1]) * (uyda() ? 1 : -1); if (f > 0) { ovz.olomon('gol', 0.7); ovz.olomon('chapak', 1); } else ovz.olomon(f ? 'oh' : 'chapak', 0.5); }
  // Natija karyeraga qaytadi. O'rtada ketilgan bo'lsa, qolgan vaqtni AI o'ynaydi
  function karTugat() {
    const u = m.us, tashladi = m.phase !== 'end', q = kar.soz, kirdi = kar.kirdi, chiqdi = m.clock; let n = 0;
    if (tashladi) { m.u = -1; m.o.auto = true; if (m.phase === 'half') S.resume(m); while (n++ < 4e4 && m.phase !== 'end') { S.step(m, null); m.ev.length = 0; } } else { whistle(3); tugash(); }
    karYop({ hisob: m.score.slice(), rey: Math.round(u.rating * 10) / 10, gol: u.goals, pas: u.assists, ulush: kirdi < 0 ? 0 : clamp((chiqdi - kirdi) / (q.half * 2), 0, 1), sprint: u.sprint, vazifaOk: !!m.task.ok, tashladi, teg: u.touches, zarba: u.shots, paslar: u.passes, kuch: q.kuch || 0, usul: Object.assign({}, m.kc.son), log: u.log.map((r) => ({ text: r.text, v: r.v, n: r.n })) });
  }
  // Sinov natijasi: ball 0..1. O'rtada chiqib ketilsa, karyera uni avtomat o'tkazilgandek hisoblaydi
  function sinovTugat(tashladi) { const G = m.mg; if (!tashladi) whistle(2); karYop(tashladi ? null : { tur: G.tur, ball: G.ball, ochko: G.ochko }); }
  function karYop(r) { const f = kar.tugadi; kar = null; mode = 'menyu'; attract(); jihozQoy(null); sahna.raqib(null, kiyim && kiyim.forma, kiyim && kiyim.ism); sahna.yangiMatch(); show('karyera'); f(r); }

  function pause() {
    mode = 'pauza'; $('davom').textContent = 'Davom etish'; $('tSarlavha').textContent = 'Tanaffusda'; $('tHisob').textContent = m.score.join(':');
    $('tMatn').textContent = m.mashq ? "Mashq to'xtatildi." : "Match to'xtatildi."; $('chiqish').textContent = m.mashq ? "Mashqni o'tkazib yuborish" : 'Matchni tugatish';
    if (tom) { $('tMatn').textContent = "Kuzatuv to'xtatildi."; $('chiqish').textContent = 'Sozlamalarga qaytish'; }
    if (kar && kar.soz && !m.mashq) { $('tMatn').textContent = "Match to'xtatildi. Hozir ketsangiz, qolganini sherigingiz o'ynaydi va murabbiy ishonchi tushadi."; $('chiqish').textContent = 'Matchdan ketish'; }
    if (m.mg) { $('tHisob').textContent = m.mg.ochko; $('tMatn').textContent = `${m.mg.nom} to'xtatildi. Hozir chiqsangiz, mashg'ulot avtomat o'tadi: foydasi 0,8 barobar.`; $('chiqish').textContent = 'Avtomatga topshirish'; }
    show('tanaffus'); $('davom').focus();
  }
  function go() { if (kar && kar.slot && m.u < 0) kir(); if (m.phase === 'half') { S.resume(m); whistle(1); } acc = 0; mode = 'match'; show(null); if (document.activeElement) document.activeElement.blur(); }
  function halftime() {
    mode = 'pauza'; whistle(2);
    const u = m.us, z = u.inZone / Math.max(1, u.off);
    $('tSarlavha').textContent = "Yarmi o'ynaldi, yana bitta bo'lim bor"; $('tHisob').textContent = m.score.join(':');
    $('tMatn').textContent = 'Murabbiy: ' + (m.task.ok ? "topshiriqni bajardingiz, zo'r. " : m.task.id === 'zona' ? `to'psiz vaqtning ${Math.round(z * 100)}% ini kerakli joyda o'tkazdingiz, 50% kerak. ` : `topshiriq: ${m.task.done}/${m.task.need}. `) +
      (z < 0.3 ? "Joyingizni tez-tez tashlab ketyapsiz, yerdagi belgiga qarang." : u.touches < 5 ? "Ko'proq bo'sh joyga chiqing va to'p so'rang." : u.losses > u.wins + 2 ? "To'pni ko'p yo'qotyapsiz, oldinroq pas bering." : 'Shu zaylda davom eting.');
    $('chiqish').textContent = kar ? 'Matchdan ketish' : 'Shu yerda tugatish'; $('davom').textContent = "Ikkinchi bo'limni boshlash"; show('tanaffus'); $('davom').focus();
  }
  function row(tb, cells) { const tr = tb.insertRow(); for (const c of cells) tr.insertCell().textContent = c; }
  function gaps() {
    const a = m.us.touchTimes, all = [0, ...a, m.clock]; let mx = 0;
    for (let i = 1; i < all.length; i++) mx = Math.max(mx, all[i] - all[i - 1]);
    return { avg: a.length ? m.clock / a.length : m.clock, max: mx };
  }
  function finish() {
    if (kar) { karTugat(); return; } if (tom) { tomosha(tom.seed + 1, tom.kim); return; }
    mode = 'yakun'; whistle(3); tugash();
    const full = m.phase === 'end', u = m.us, [a, b] = m.score, q = gaps(), off = (100 * u.off) / Math.max(1, u.off + u.onBall);
    $('sababQator').hidden = full;
    $('yNatija').textContent = !full ? "Match oxirigacha o'ynalmadi" : a > b ? "G'alaba" : a === b ? 'Durang' : "Mag'lubiyat";
    $('yHisob').textContent = `${a}:${b}`; $('yRey').textContent = fmt(u.rating);
    const st = $('yStat'); st.textContent = '';
    m.rep = [
      ["O'ynalgan vaqt", `${m.clock.toFixed(0)} / ${m.o.half * 2} soniya`],
      ["To'psiz o'tgan vaqt", `${off.toFixed(0)}%`],
      ["To'pga teginish", u.touches ? `${u.touches} marta, o'rtacha har ${q.avg.toFixed(0)} soniyada` : 'bir marta ham emas'],
      ['Sizga berilgan pas / yetib kelgani', `${u.passIn} / ${u.passGot}`],
      ["Eng uzoq to'psiz qolgan payt", `${q.max.toFixed(0)} soniya`],
      ["To'p so'radingiz / keldi", `${u.req} / ${u.reqOk}`],
      ['Ideal zonada', `${((100 * u.inZone) / Math.max(1, u.off)).toFixed(0)}%`],
      ["To'pni qaytarib olish / yo'qotish", `${u.wins} / ${u.losses}${u.losses ? ` (oyoqdan ${u.yoq[0]}, pasda ${u.yoq[1]})` : ''}`],
      ['Fint / raqib aldandi', `${m.fs.n} / ${m.fs.ok}`],
      ['Uslub ochkosi', `${m.kc.bank}`],
      ['Taglikda aldash / hamladan qochish', `${m.kc.son.aldash || 0} (${m.kc.chiq[0]}) / ${m.kc.son.vaqt || 0}`],
      ["Oyoq orasidan / ustidan o'tkazish", `${m.kc.panna[1]} (${m.kc.panna[0]}) / ${m.kc.osh[1]} (${m.kc.osh[0]})`],
      ['Atrofga qarash', `${u.scans} marta`],
      ['Tezlatilgan vaqt', `${ffTime.toFixed(0)} soniya`],
      ['Kadr tezligi', `${(frames / Math.max(0.1, realTime)).toFixed(0)} FPS${sahna.yuk.past > 1 ? `, grafika ${sahna.yuk.eng} pog'onagacha pasayib turdi: ${sahna.yuk.past.toFixed(0)} soniya` : ''}`],
    ];
    for (const r of m.rep) if (!/^(Atrofga|Tezlatilgan)/.test(r[0]) || !r[1].startsWith('0 ')) row(st, r); // nol bo'lsa faqat nusxada qoladi
    const lg = $('yLog'); lg.textContent = '';
    row(lg, ["Boshlang'ich", '6,0']);
    // ikkala jadval ekranga sig'ishi uchun eng ta'sirlilari alohida, qolgani bitta qatorda
    const lj = u.log.sort((x, y) => Math.abs(y.v) - Math.abs(x.v)), ln = 20 - st.rows.length, lk = lj.length > ln ? lj.slice(0, ln - 1).concat({ text: 'Qolganlari', v: lj.slice(ln - 1).reduce((s, r) => s + r.v, 0), n: 1 }) : lj;
    for (const r of lk) row(lg, [r.text + (r.n > 1 ? ` (${r.n} marta)` : ''), (r.v > 0 ? '+' : '') + fmt(r.v, Math.abs(r.v * 10 % 1) > 0.01 && Math.abs(r.v * 10 % 1) < 0.99 ? 2 : 1)]);
    asked = false; $('s1').parentNode.classList.remove('diqqat');
    $('nusxa').textContent = 'Natijalarni nusxalash'; $('nIzoh').textContent = 'Nusxalangan matnni menga yuborsangiz, keyingi sozlashni shunga qarab qilaman.';
    document.querySelectorAll('[data-q] input').forEach((i) => { i.checked = false; });
    save(); show('yakun'); $('yNatija').tabIndex = -1; $('yNatija').focus({ preventScroll: true });
  }
  function report() {
    const names = { ...(m.phase === 'end' ? {} : { sabab: "Nega to'xtatdi" }), qiziq: "To'psiz o'ynash qiziqligi (1-5)", top: "To'p yetarli keldimi", bahs: 'Yakkama-yakka bahslar' };
    return [`OWFootball 5x5 3D sinov, ${streak}-match (${opts.role}, qiyinlik ${['oson', "o'rta", 'qiyin'][+opts.diff]}, munosabat ${opts.rel}${kuz ? `, aql ${opts.aql ? 'yangi' : 'hozirgi'}` : ''}, energiya ${opts.energy}, zona ${opts.zona === '0' ? 'yashirin' : "ko'rinadi"})`,
      `Hisob ${m.score.join(':')}, reyting ${fmt(m.us.rating)}, gol ${m.us.goals}, golli pas ${m.us.assists}`,
      ...m.rep.map((r) => `${r[0]}: ${r[1]}`), `Probel bilan urinish / olindi: ${m.avto.join(' / ')}`, ...Object.keys(names).map((k) => `${names[k]}: ${answers[k] || '-'}`),
      `Izoh: ${$('izoh').value.trim() || '-'}`].join('\n');
  }
  // Har match yakunida yoziladi, javob berilganda oxirgi yozuv yangilanadi (update)
  function save(update) {
    const r = report();
    if (update) hist[hist.length - 1] = r; else hist.push(r);
    try {
      const a = JSON.parse(localStorage.getItem('owf5x5') || '[]');
      if (update) a.pop();
      a.push({ d: new Date().toISOString(), r });
      localStorage.setItem('owf5x5', JSON.stringify(a.slice(-50)));
    } catch (e) { /* saqlash imkoni yo'q */ }
  }

  const Q = { sabab: ['Zerikdim', 'Nima qilishni bilmadim', "To'p kelmadi", 'Boshqaruv qiyin', 'Sekin ishladi', 'Shunchaki sinadim'], qiziq: ['1', '2', '3', '4', '5'], top: ['Kam', 'Yetarli', "Ko'p"], bahs: ['Juda oson', 'Yaxshi', 'Juda qiyin'] };
  document.querySelectorAll('[data-q]').forEach((box) => {
    const k = box.dataset.q;
    for (const v of Q[k]) {
      const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
      i.type = 'radio'; i.name = 'q_' + k; i.value = v; s.textContent = k === 'qiziq' ? { 1: '1 zerikarli', 5: '5 juda qiziq' }[v] || v : v; l.append(i, s); box.append(l);
      i.addEventListener('change', () => { answers[k] = v; save(true); if (answers.qiziq) copy(); });
    }
  });
  ["O'chiq", 'Past', "O'rtacha", 'Baland'].forEach((n, v) => { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'); i.type = 'radio'; i.name = 'ovozD'; i.value = v; s.textContent = n; l.append(i, s); $('ovozTanlov').append(l); i.addEventListener('change', () => { ovozDaraja(v); ovz.menyu('zarba', 0.8); }); });
  const ovozBelgi = () => document.querySelectorAll('[name=ovozD]').forEach((i) => { i.checked = +i.value === ovz.daraja; });
  $('izoh').addEventListener('input', () => { save(true); $('nusxa').textContent = 'Natijalarni nusxalash'; $('nIzoh').textContent = "Izohni yozib bo'lgach, nusxalash tugmasini bosing."; });
  $('soz').addEventListener('submit', (e) => { e.preventDefault(); opts = Object.fromEntries(new FormData(e.target)); fullscreen(); start(); });
  $('davom').addEventListener('click', () => { fullscreen(); go(); });
  $('chiqish').addEventListener('click', () => (tom ? tomYop() : m.mg ? sinovTugat(true) : m.mashq ? real() : finish()));
  $('mashqTugma').addEventListener('click', () => { opts = Object.fromEntries(new FormData($('soz'))); fullscreen(); mashq(); });
  $('yana').addEventListener('click', () => { fullscreen(); start(); });
  $('menyu').addEventListener('click', () => { mode = 'menyu'; attract(); show('bosh'); });
  async function copy() {
    const txt = hist.join('\n\n'), q = $('s1').parentNode; let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
      const a = document.createElement('textarea'), f = document.activeElement; a.value = txt; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove();
      if (f) f.focus({ preventScroll: true });
    }
    q.classList.remove('diqqat');
    $('nusxa').textContent = ok ? 'Nusxalandi' : "Nusxalab bo'lmadi";
    $('nIzoh').textContent = ok ? `Natija nusxalandi. ${document.fullscreenElement ? "Esc bosib to'liq ekrandan chiqing va" : 'Endi'} uni menga yuboring (Ctrl+V).` : 'Brauzer nusxalashga ruxsat bermadi. Tugmani yana bir marta bosing.';
  }
  if (kuz) { $('aqlIzoh').hidden = Object.keys(window.Aql.YANGI).length > 0; $('kuzat').addEventListener('click', () => { opts = Object.fromEntries(new FormData($('soz'))); fullscreen(); tomosha(1 + ((Math.random() * 999) | 0), opts.aql); }); }
  let asked = false;
  $('nusxa').addEventListener('click', () => {
    // javobsiz natija kam foyda beradi: birinchi bosishda savolga qaytaramiz, ikkinchisida baribir nusxalaymiz
    if (!answers.qiziq && !asked) {
      asked = true; const q = $('s1').parentNode; q.classList.add('diqqat'); q.scrollIntoView({ block: 'center' });
      $('nusxa').textContent = 'Javobsiz nusxalash'; $('nIzoh').textContent = "Avval 1-savolga javob bering: natija o'zi nusxalanadi.";
      return;
    }
    copy();
  });

  attract(); show($('karyera') ? 'karyera' : 'bosh'); // karyera sahifasida sinov oynasi bir lahzaga ham chiqmaydi
  cam.x = -L - 9; cs = Math.cos(cam.pitch); sn = Math.sin(cam.pitch);
  requestAnimationFrame(frame);
  window.OWF = { get m() { return m; }, get mode() { return mode; }, get ff() { return ff; }, get slow() { return slowT; }, ground, aim: aimPt, proj, cam, tick, report, sahna, ovoz: { get daraja() { return ovz.daraja; }, set daraja(v) { ovozDaraja(v); }, menyu: ovz.menyu, joy: ovz.joy, chalgich: ovz },
    karyera: { // karyera/ui.js shu funksiyalar orqali ishlaydi
      korinish(liga, forma, ism) { kiyim = { forma, ism }; document.documentElement.style.setProperty('--biz', forma ? forma.belgi : '#f4b400'); sahna.kor(liga); ovz.joy(liga || 0); sahna.raqib(null, forma, ism); }, // qaysi ligada va qaysi klubdasiz: maydon ko'rinishi va formangiz
      menyu() { mode = 'menyu'; show('karyera'); },
      qahramon(q) { if (!qah && q) Object.assign(qk, q); qah = q; }, // futbolchingiz kadrning qayerida va qanchalik yaqin tursin
      match(soz, ekran, tugadi) { opts = { role: soz.role, rel: soz.rel, energy: soz.energy, diff: soz.diff, half: soz.half, zona: '1', ekran }; kar = { soz, tugadi }; fullscreen(); start(); },
      sinov(soz, ekran, tugadi) { opts = { role: soz.role, rel: 50, energy: soz.energy, diff: soz.diff, half: 120, zona: '1', ekran }; kar = { sinov: soz, tugadi }; fullscreen(); begin(false); },
      mashq(soz, ekran, tugadi) { opts = { role: soz.role, rel: 50, energy: 80, diff: soz.diff, half: 120, zona: '1', ekran }; kar = { mashq: true, tugadi }; fullscreen(); mashq(); },
    } };
})();
