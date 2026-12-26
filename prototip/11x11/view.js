/* OWFootball 11x11 sinov: ko'rinish, boshqaruv, ovoz va hisobot. Match mantig'i sim.js da. */
(function () {
  'use strict';
  const S = window.Sim, { L, W, GW, GH, DT, clamp, hyp } = S;
  const $ = (id) => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d');
  const C = {
    anor: '#c8283f', anorT: '#8d1b2d', oq: '#eef1f5', kok: '#2a5da3', zar: '#ffc94d', koshin: '#58c4c0',
    chiziq: '#efe5cd', yer1: '#1f6163', yer2: '#1b5759', teri: ['#d9a27a', '#c48a60', '#e2b48e', '#a9724c', '#cf9870'],
  };

  let VW = 0, VH = 0, K = 1, m = null, mode = 'menyu', opts = {}, camMode = 0, sound = true;
  let acc = 0, last = 0, slowT = 0, ff = false, ffTime = 0, realTime = 0, t = 0;
  let trail = [], zoneV = { x: 0, y: 0 }, bigT = 0, answers = {}, streak = 0, laneV = 1, frames = 0, rawDt = 0;
  const hist = [];
  const cam = { x: -30, y: 0, h: 14, pitch: 0.6, F: 800 };

  function resize() {
    const r = Math.min(window.devicePixelRatio || 1, 1.5);
    VW = window.innerWidth; VH = window.innerHeight;
    // K: yozuv va belgilar o'lchami, 1280x720 da 1, 1920x1080 da 1,5
    const wide = VW >= 900 && VW / VH > 1.15, root = document.documentElement;
    K = wide ? clamp(Math.min(VW / 1280, VH / 720), 0.7, 3) : 1;
    root.style.setProperty('--k', K.toFixed(3)); root.classList.toggle('keng', wide);
    cv.width = Math.round(VW * r); cv.height = Math.round(VH * r);
    g.setTransform(r, 0, 0, r, 0, 0);
  }
  window.addEventListener('resize', resize); resize();

  const odam = window.Odam(g, (x, y, z) => proj(x, y, z), C); // futbolchilar skeleti: odam.js

  /* ---------- Kamera ---------- */

  let cs = 1, sn = 0;
  function toCam(x, y, z) {
    const dx = x - cam.x, dz = z - cam.h;
    return [y - cam.y, dx * sn + dz * cs, dx * cs - dz * sn];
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
  // 3D ko'pburchakni yaqin tekislik bilan kesib chizish
  function poly(pts, fill, stroke, lw) {
    const cpts = pts.map((p) => toCam(p[0], p[1], p[2] || 0)), out = [];
    for (let i = 0; i < cpts.length; i++) {
      const a = cpts[i], b = cpts[(i + 1) % cpts.length], ia = a[2] >= NEAR, ib = b[2] >= NEAR;
      if (ia) out.push(a);
      if (ia !== ib) { const k = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]); }
    }
    if (out.length < 3) return;
    g.beginPath();
    out.forEach((c, i) => { const p = scr(c); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = (lw || 1) * K; g.stroke(); }
  }
  function seg(x0, y0, z0, x1, y1, z1, color, lw) {
    const a = toCam(x0, y0, z0), b = toCam(x1, y1, z1);
    if (a[2] < NEAR && b[2] < NEAR) return;
    const cut = (p, q) => { const k = (NEAR - p[2]) / (q[2] - p[2]); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, NEAR]; };
    const p = scr(a[2] < NEAR ? cut(a, b) : a), q = scr(b[2] < NEAR ? cut(b, a) : b);
    g.strokeStyle = color; g.lineWidth = lw * K; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
  }
  function disc(x, y, r, fill, stroke, lw, from, to) {
    const pts = [], n = 28, a0 = from || 0, a1 = to === undefined ? Math.PI * 2 : to;
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, 0.02]); }
    if (to === undefined) { pts.pop(); poly(pts, fill, stroke, lw); return; }
    for (let i = 0; i < n; i++) seg(pts[i][0], pts[i][1], 0.02, pts[i + 1][0], pts[i + 1][1], 0.02, stroke, lw);
  }

  // Kamera doim hujum tomonga qaraydi. To'p sizdan uzoqlashsa orqaga va balandga chiqadi, lekin siz kichrayib ketmaysiz
  function camera(dt) {
    const b = m.b, u = m.u >= 0 && mode !== 'menyu' ? m.P[m.u] : null;
    let tx, ty, th, tp;
    const aspect = VW / VH;
    cam.F = VH * (aspect > 1.3 ? 0.98 : 0.8);
    const wide = VW / 2 / cam.F;
    if (!u) { tx = clamp(b.x - 30, -L - 14, L - 40); ty = b.y * 0.5; th = 14; tp = 0.42; }
    else {
      const hi = camMode === 1, sy = clamp(b.y - u.y, -30, 30);
      ty = u.y + sy * 0.4;
      const half = Math.abs(sy) * 0.6 + 3, d0 = hi ? 19 : 13;
      // orqada qolgan to'p yoki zona vazifa yozuvidan yuqorida ko'rinib tursin
      const zb = b.owner !== m.u && opts.zona !== '0' ? u.x - m.zone.x + 1.5 : 0, back = clamp(Math.max(u.x - b.x, zb), 0, 24);
      const d = Math.max(d0, Math.min(30, half / wide / 0.9), back > 0.5 ? Math.min(31, (back + 6) / 0.75) : 0);
      tx = Math.max(u.x - d, -L - 20);
      th = (hi ? 17 : 7) + (d - d0) * (hi ? 0.35 : 0.42);
      tp = (hi ? 0.72 : 0.37) + (d - d0) * 0.0085;
    }
    const r = Math.min(1, dt * (mode === 'match' ? 3.2 : 1.5));
    cam.x += (tx - cam.x) * r; cam.y += (ty - cam.y) * r; cam.h += (th - cam.h) * r; cam.pitch += (tp - cam.pitch) * r;
    cs = Math.cos(cam.pitch); sn = Math.sin(cam.pitch);
  }

  /* ---------- Sahna ---------- */

  const rnd = (() => { let a = 77; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
  const HOUSES = [], TREES = [], PEAKS = [], CROWD = [];
  for (let y = -120; y < 120;) { const w = 9 + rnd() * 12; HOUSES.push({ y, w, x: L + 26 + rnd() * 16, h: 5 + rnd() * 7, c: ['#5a3b41', '#6a4643', '#4c3a4a', '#73504a'][(rnd() * 4) | 0], win: rnd() }); y += w + rnd() * 4; }
  for (let i = 0; i < 30; i++) TREES.push({ y: -125 + i * 8.6 + rnd() * 5, x: L + 34 + rnd() * 12, h: 11 + rnd() * 9 });
  for (let i = 0; i <= 40; i++) PEAKS.push([-420 + i * 21, 10 + Math.abs(Math.sin(i * 1.7) * 13) + rnd() * 9]);
  for (let i = 0; i < 260; i++) CROWD.push([(rnd() * 2 - 1) * (W + 2), (rnd() * 4) | 0, ['#d9a27a', '#c8283f', '#e6d9c0', '#58c4c0', '#8d8fa5', '#ffc94d'][(rnd() * 6) | 0]]);

  function scene() {
    const hz = clamp(VH / 2 - cam.F * Math.tan(cam.pitch), -400, VH);
    const sky = g.createLinearGradient(0, hz - VH * 0.55, 0, hz + 4);
    sky.addColorStop(0, '#26304f'); sky.addColorStop(0.55, '#8a5566'); sky.addColorStop(0.85, '#e58f5c'); sky.addColorStop(1, '#f6bd77');
    g.fillStyle = sky; g.fillRect(0, 0, VW, Math.max(0, hz + 4));
    g.fillStyle = '#4a3a3d'; g.fillRect(0, hz, VW, VH - hz);
    if (hz > -120) {
      poly([[380, -420, 0], ...PEAKS.map((p) => [380, p[0], p[1]]), [380, 420, 0]], '#7c5768');
      for (const tr of TREES) {
        const a = proj(tr.x + 14, tr.y, 0), b = proj(tr.x + 14, tr.y, tr.h);
        if (a && b) { g.fillStyle = '#33383f'; g.beginPath(); g.ellipse(a.X, (a.Y + b.Y) / 2, (a.Y - b.Y) * 0.11, (a.Y - b.Y) / 2, 0, 0, 7); g.fill(); }
      }
      for (const h of HOUSES) {
        poly([[h.x, h.y, 0], [h.x, h.y + h.w, 0], [h.x, h.y + h.w, h.h], [h.x, h.y, h.h]], h.c);
        poly([[h.x - 0.3, h.y - 0.3, h.h], [h.x - 0.3, h.y + h.w + 0.3, h.h], [h.x - 0.3, h.y + h.w + 0.3, h.h + 0.5], [h.x - 0.3, h.y - 0.3, h.h + 0.5]], '#3a2a33');
        for (let k = 1; k < h.w - 1.5; k += 2.6) if ((k * 7 + h.win * 10) % 3 > 1) poly([[h.x - 0.1, h.y + k, 1.3], [h.x - 0.1, h.y + k + 1, 1.3], [h.x - 0.1, h.y + k + 1, 2.6], [h.x - 0.1, h.y + k, 2.6]], '#ffd58a');
      }
    }
    // tribunalar: hujum tomonda odamlar bilan, yonlarda past
    for (let i = 0; i < 4; i++) poly([[L + 8 + i * 2, -W - 4, i * 1.1], [L + 8 + i * 2, W + 4, i * 1.1], [L + 8 + i * 2, W + 4, i * 1.1 + 1.1], [L + 8 + i * 2, -W - 4, i * 1.1 + 1.1]], i % 2 ? '#3d3348' : '#453a50');
    if (hz > -120) for (const c of CROWD) { const a = proj(L + 8 + c[1] * 2, c[0], c[1] * 1.1 + 1.35); if (a && a.X > -9 && a.X < VW + 9) { g.fillStyle = c[2]; const q = a.s * 0.5; g.fillRect(a.X - q / 2, a.Y - q / 2, q, q); } }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) poly([[-L - 4, s * (W + 8 + i * 2), i], [L + 4, s * (W + 8 + i * 2), i], [L + 4, s * (W + 8 + i * 2), i + 1], [-L - 4, s * (W + 8 + i * 2), i + 1]], i % 2 ? '#3d3348' : '#453a50');
    // maydon
    poly([[-L - 7, -W - 7], [L + 7, -W - 7], [L + 7, W + 7], [-L - 7, W + 7]], '#28504d');
    for (let i = 0; i < 20; i++) { const x = -L + i * 5; poly([[x, -W], [x + 5.03, -W], [x + 5.03, W], [x, W]], i % 2 ? C.yer1 : C.yer2); }
    const ln = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, n = hyp(dx, dy), a = (-dy / n) * 0.07, b = (dx / n) * 0.07; poly([[x0 + a, y0 + b], [x1 + a, y1 + b], [x1 - a, y1 - b], [x0 - a, y0 - b]], C.chiziq); };
    ln(0, -W, 0, W); ln(-L, -W, L, -W); ln(-L, W, L, W); ln(L, -W, L, W); ln(-L, -W, -L, W);
    disc(0, 0, 9.15, null, C.chiziq, 2); disc(0, 0, 0.22, C.chiziq);
    for (const s of [-1, 1]) {
      for (const [d, w] of [[S.BOX, S.BOXW], [5.5, 9.15]]) { ln(s * L, -w, s * (L - d), -w); ln(s * L, w, s * (L - d), w); ln(s * (L - d), -w, s * (L - d), w); }
      disc(s * (L - 11), 0, 0.2, C.chiziq);
      const q = Math.acos(5.5 / 9.15), c = s > 0 ? Math.PI : 0;
      disc(s * (L - 11), 0, 9.15, null, C.chiziq, 2, c - q, c + q);
      for (const k of [-1, 1]) { const a0 = s > 0 ? (k > 0 ? Math.PI : Math.PI / 2) : (k > 0 ? -Math.PI / 2 : 0); disc(s * L, k * W, 1, null, C.chiziq, 2, a0, a0 + Math.PI / 2); seg(s * L, k * W, 0, s * L, k * W, 1.5, '#f4ead6', 2); poly([[s * L, k * W, 1.5], [s * L, k * W, 1.1], [s * L, k * W - k * 0.55, 1.3]], C.zar); }
    }
    // bortlar
    const board = (x0, y0, x1, y1) => {
      poly([[x0, y0, 0], [x1, y1, 0], [x1, y1, 0.9], [x0, y0, 0.9]], C.anorT);
      poly([[x0, y0, 0.82], [x1, y1, 0.82], [x1, y1, 0.94], [x0, y0, 0.94]], C.zar);
    };
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) board(-L + i * 10, s * (W + 6), -L + i * 10 + 10, s * (W + 6));
    board(L + 6, -W - 6, L + 6, W + 6);
    goalFrame(1, 1);
  }
  function nearWall() { goalFrame(-1, 0.75); }
  function goalFrame(s, a) {
    const x = s * L, bx = s * (L + 1.9), net = `rgba(245,240,228,${0.26 * a})`;
    for (let i = 0; i <= 8; i++) { const y = -GW + (i * GW) / 4; seg(x, y, GH, bx, y, GH * 0.75, net, 1); seg(bx, y, 0, bx, y, GH * 0.75, net, 1); }
    for (let i = 0; i <= 4; i++) { const z = (i * GH * 0.75) / 4; seg(bx, -GW, z, bx, GW, z, net, 1); for (const q of [-1, 1]) seg(x, q * GW, z * 1.33, bx, q * GW, z, net, 1); }
    const p = proj(x, 0, 0), w = p ? Math.max(2, p.s * 0.11) : 2, col = `rgba(255,255,255,${a})`;
    seg(x, -GW, 0, x, -GW, GH, col, w); seg(x, GW, 0, x, GW, GH, col, w); seg(x, -GW - 0.03, GH, x, GW + 0.03, GH, col, w);
  }

  /* ---------- Futbolchilar ---------- */

  function player(p, x, y) {
    const a = proj(x, y, 0);
    if (!a || a.X < -200 || a.X > VW + 200) return;
    const me = p.i === m.u;
    odam.draw(m, p);
    if (me && mode !== 'menyu') {
      const top = proj(x, y, 2.12);
      if (top) { const k = clamp(top.s * 0.16, 6 * K, 14 * K); g.fillStyle = C.zar; g.beginPath(); g.moveTo(top.X - k, top.Y - k); g.lineTo(top.X + k, top.Y - k); g.lineTo(top.X, top.Y + k * 0.4); g.fill(); }
    }
    if (m.zone && m.zone.kind === 'ushla' && m.zone.man === p.i && opts.zona !== '0' && mode === 'match') tag(x, y, 'Sizniki', '#fff');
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

  function ballDraw(x, y, z) {
    disc(x, y, 0.17, 'rgba(8,16,24,.45)');
    for (let i = 0; i < trail.length; i++) { const q = trail[i], a = proj(q[0], q[1], q[2] + 0.12); if (a) { g.fillStyle = `rgba(255,244,214,${0.04 + 0.022 * i})`; g.beginPath(); g.arc(a.X, a.Y, a.s * (0.03 + 0.009 * i), 0, 7); g.fill(); } }
    const a = proj(x, y, z + 0.15); if (!a) return;
    odam.ballSkin(m, a.X, a.Y, Math.max(4 * K, a.s * 0.15));
  }

  /* ---------- O'yinchiga yordamchi belgilar ---------- */

  let lineV = 0;
  const live = () => m.phase === 'play' || m.phase === 'set';
  function guides(x, y) {
    const u = m.P[m.u], z = m.zone, mine = m.b.owner === m.u;
    disc(x, y, 0.62, 'rgba(255,201,77,.16)', 'rgba(20,26,43,.6)', 5);
    disc(x, y, 0.62, null, C.zar, 3, -Math.PI, -Math.PI + (Math.PI * 2 * u.N) / 100);
    if (opts.zona !== '0' && !mine && live() && z.kind !== 'boshtop' && z.kind !== 'qabul') {
      const def = ['bosim', 'ushla', 'yop', 'shakl'].includes(z.kind), run = z.kind === 'yoriq', c = def ? '238,241,245' : run ? '127,227,161' : z.kind === 'ofsayd' ? '255,122,107' : '255,201,77';
      const d = hyp(zoneV.x - x, zoneV.y - y), pulse = 0.5 + 0.5 * Math.sin(t * (run ? 11 : 4));
      if (z.kind !== 'bosim') disc(zoneV.x, zoneV.y, 3, `rgba(${c},${d < 3.4 ? 0.1 : 0.2 + pulse * 0.1})`, `rgba(${c},.85)`, 2);
      if (d > 4) {
        const ax = (zoneV.x - x) / d, ay = (zoneV.y - y) / d;
        for (let i = 0; i < (run ? 5 : 3); i++) {
          const q = 1.3 + i * 0.7, k = 0.34;
          poly([[x + ax * (q + 0.42), y + ay * (q + 0.42), 0.03], [x + ax * q - ay * k, y + ay * q + ax * k, 0.03], [x + ax * (q + 0.14), y + ay * (q + 0.14), 0.03], [x + ax * q + ay * k, y + ay * q - ax * k, 0.03]], `rgba(${c},${0.95 - i * (run ? 0.12 : 0.25)})`);
        }
      }
      // qaysi raqibga pas yo'lini yopayotganingiz
      if ((z.kind === 'yop' || z.kind === 'ushla') && z.man >= 0 && m.b.owner >= 0) {
        const q = m.P[z.man], on = z.kind === 'yop' && d < 3.4;
        if (z.kind === 'yop') { g.globalAlpha = 0.55; seg(m.b.x, m.b.y, 0.04, q.x, q.y, 0.04, on ? '#7fe3a1' : '#fff', 2); g.globalAlpha = 1; }
        disc(q.x, q.y, 0.9, null, 'rgba(255,255,255,.75)', 2);
      }
    }
    // ofsayd chizig'i: hujumda va chiziqqa yaqin bo'lsangiz
    if (m.ctrl === 0 && live() && !mine && x > m.line[0] - 14 && m.line[0] > 0.5) {
      lineV += (m.line[0] - lineV) * 0.25;
      const over = x > m.line[0] + 0.3;
      for (let q = -W; q < W; q += 4) if (Math.abs(q + 1 - y) < 22) seg(lineV, q, 0.03, lineV, q + 2.2, 0.03, over ? '#ff7a6b' : 'rgba(238,241,245,.6)', over ? 3 : 2);
    } else lineV = m.line[0];
    if (opts.zona !== '0' && live()) {
      const b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null, pulse = 0.5 + 0.5 * Math.sin(t * 9);
      if (o && o.team === 0 && !mine) {
        // to'p egasidan sizgacha pas yo'li: yashil ochiq, qizil yopiq
        laneV += (S.laneToUser(m) - laneV) * 0.2;
        g.globalAlpha = 0.7; seg(m.b.x, m.b.y, 0.04, x, y, 0.04, laneV > 0.65 ? '#7fe3a1' : laneV > 0.35 ? C.zar : '#ff7a6b', 3); g.globalAlpha = 1;
      } else if (z.kind === 'qabul') {
        seg(b.x, b.y, 0.04, zoneV.x, zoneV.y, 0.04, '#7fe3a1', 4);
        disc(zoneV.x, zoneV.y, 1.1 + pulse * 0.4, 'rgba(127,227,161,.35)', '#7fe3a1', 4);
      } else if (z.kind === 'boshtop') disc(zoneV.x, zoneV.y, 0.7 + pulse * 0.2, 'rgba(255,255,255,.18)', '#fff', 3);
    }
    if (m.t - m.scanT < 1.6) {
      for (const p of m.P) {
        const far = hyp(p.x - x, p.y - y);
        if (p.i === m.u || p.role === 'dv' || far > 38) continue;
        if (p.team === 0) {
          const ln = S.lane(m, x, y, p.x, p.y, 0, S.laneV(far)), op = S.nearestOpp(m, p.x, p.y, 0, true).d;
          const col = ln > 0.6 && op > 2.5 ? '#7fe3a1' : ln > 0.35 ? C.zar : '#ff7a6b';
          disc(p.x, p.y, 0.95, null, col, 3); seg(x, y, 0.05, p.x, p.y, 0.05, col, 2);
        } else if (far < 11) disc(p.x, p.y, 0.8, 'rgba(255,110,95,.28)', '#ff7a6b', 2);
      }
    }
    if (m.charge > 0) {
      const p = proj(x, y, 0);
      if (p) { const w = 84 * K, X = p.X - w / 2, Y = p.Y + 18 * K; g.fillStyle = 'rgba(20,26,43,.8)'; g.fillRect(X - 2 * K, Y - 2 * K, w + 4 * K, 12 * K); g.fillStyle = m.charge > 0.9 ? '#ff7a6b' : C.zar; g.fillRect(X, Y, w * m.charge, 8 * K); }
    }
    if (mine) {
      const a = aimVec(u);
      const q = S.pickMate(m, u, a[0], a[1], a[2]);
      if (q) disc(q.x, q.y, 0.75, 'rgba(255,255,255,.14)', '#fff', 2.5);
    }
    const ap = inp.aimOn && mine ? ground(mouse.x, mouse.y) : null;
    if (ap) disc(ap.x, ap.y, 0.25, null, 'rgba(255,255,255,.8)', 2);
  }
  function aimVec(u) {
    const a = inp.aimOn ? ground(mouse.x, mouse.y) : null;
    if (a) { const dx = a.x - u.x, dy = a.y - u.y, d = hyp(dx, dy); if (d > 0.6) return [dx / d, dy / d, d]; }
    const n = hyp(cur.mx, cur.my);
    return n > 0.2 ? [cur.mx / n, cur.my / n, 10] : [u.fx, u.fy, 10];
  }

  // Kichik xarita doim ko'rinadi: katta maydonda to'p ko'pincha ekrandan tashqarida
  function radar() {
    const k = 2.3 * K, w = L * 2 * k, h = W * 2 * k, X = VW - h - 22 * K, Y = VH - w - 22 * K, on = m.t - m.scanT < 1.6;
    g.fillStyle = `rgba(20,26,43,${on ? 0.88 : 0.66})`; g.fillRect(X - 5 * K, Y - 5 * K, h + 10 * K, w + 10 * K);
    g.strokeStyle = 'rgba(239,229,205,.45)'; g.lineWidth = K; g.strokeRect(X, Y, h, w); g.beginPath(); g.moveTo(X, Y + w / 2); g.lineTo(X + h, Y + w / 2); g.stroke();
    for (const s of [0, 1]) g.strokeRect(X + (W - S.BOXW) * k, s ? Y + w - S.BOX * k : Y, S.BOXW * 2 * k, S.BOX * k);
    const at = (x, y) => [X + (y + W) * k, Y + (L - x) * k], dot = (x, y, r, c) => { const q = at(x, y); g.fillStyle = c; g.beginPath(); g.arc(q[0], q[1], r * K, 0, 7); g.fill(); };
    if (opts.zona !== '0' && live() && !['top', 'qabul', 'boshtop'].includes(m.zone.kind)) { const q = at(zoneV.x, zoneV.y); g.strokeStyle = m.ctrl ? 'rgba(238,241,245,.9)' : C.zar; g.lineWidth = 1.5 * K; g.beginPath(); g.arc(q[0], q[1], 7 * K, 0, 7); g.stroke(); }
    for (const p of m.P) if (p.i !== m.u) dot(p.x, p.y, 3.1, p.team ? C.oq : C.anor);
    const u = m.P[m.u]; dot(u.x, u.y, 6, '#141a2b'); dot(u.x, u.y, 4.8, C.zar);
    const q = at(clamp(m.b.x, -L, L), clamp(m.b.y, -W, W)); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.2 * K; g.beginPath(); g.arc(q[0], q[1], 3.2 * K, 0, 7); g.fill(); g.stroke();
  }
  // To'p kadrda bo'lmasa, ekran chetida yo'nalish va masofa
  function ballArrow(bx, by) {
    const u = m.P[m.u], d = hyp(bx - u.x, by - u.y), a = proj(bx, by, 0.2);
    if (a && a.X > 0 && a.X < VW && a.Y > 0 && a.Y < VH) return;
    const c = proj(u.x, u.y, 0.9) || { X: VW / 2, Y: VH / 2 }, ang = Math.atan2(-(bx - u.x), by - u.y), cx = Math.cos(ang), cy = Math.sin(ang);
    const px = 60 * K, k = Math.min(cx > 0 ? (VW - px - c.X) / cx : cx < 0 ? (px - c.X) / cx : 1e9, cy > 0 ? (VH - 150 * K - c.Y) / cy : cy < 0 ? (120 * K - c.Y) / cy : 1e9);
    const X = c.X + cx * k, Y = c.Y + cy * k;
    g.save(); g.translate(X, Y); g.scale(K, K);
    g.fillStyle = 'rgba(20,26,43,.85)'; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '600 14px Bahnschrift, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.fillText(d.toFixed(0) + ' m', 0, 5);
    g.rotate(ang); g.fillStyle = m.ctrl ? C.oq : C.anor; g.beginPath(); g.moveTo(36, 0); g.lineTo(24, -8); g.lineTo(24, 8); g.fill(); g.restore();
  }

  function draw(al, dt) {
    const lerp = (a, b) => a + (b - a) * al, b = m.b;
    camera(dt);
    g.clearRect(0, 0, VW, VH);
    scene();
    zoneV.x += (m.zone.x - zoneV.x) * Math.min(1, dt * 7); zoneV.y += (m.zone.y - zoneV.y) * Math.min(1, dt * 7);
    const pos = m.P.map((p) => [lerp(p.px, p.x), lerp(p.py, p.y)]);
    for (const e of m.ev) odam.event(m, e);
    odam.update(m, pos, al);
    const [bx, by, bz] = odam.ball(m, lerp(b.px, b.x), lerp(b.py, b.y), lerp(b.pz, b.z));
    if (b.owner < 0 && (b.kind === 'zarba' || b.z > 0.6 || hyp(b.vx, b.vy) > 16)) { if (dt > 0) trail.push([bx, by, bz]); } else trail.splice(0, 2);
    if (trail.length > 10) trail.shift();
    for (const p of m.P) odam.shadow(p);
    if (m.u >= 0 && mode !== 'menyu') guides(pos[m.u][0], pos[m.u][1]);
    const list = m.P.map((p, i) => ({ x: pos[i][0], f: () => player(p, pos[i][0], pos[i][1]) }));
    list.push({ x: bx - 0.02, f: () => ballDraw(bx, by, bz) });
    list.sort((p, q) => q.x - p.x);
    for (const o of list) o.f();
    // to'p sizning tanangiz ortida qolsa ham ko'rinib tursin
    if (m.u >= 0 && mode !== 'menyu' && bx > pos[m.u][0] && hyp(bx - pos[m.u][0], by - pos[m.u][1]) < 2.4) ballDraw(bx, by, bz);
    nearWall();
    if (mode === 'match') { ballArrow(bx, by); radar(); }
  }

  /* ---------- Boshqaruv ---------- */

  const keys = {}, mouse = { x: 0, y: 0, l: false }, inp = { aimOn: false }, edge = {};
  let cur = { mx: 0, my: 0 }, pad = {};
  const GAME = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'KeyQ', 'KeyE', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'KeyT'];
  window.addEventListener('keydown', (e) => {
    if (mode === 'match' && GAME.includes(e.code)) e.preventDefault();
    if (e.repeat) { if (e.code === 'Space' && e.target.tagName !== 'TEXTAREA') e.preventDefault(); return; } // bosib turilgan probel tanaffusni yopib yubormasin
    if (e.code === 'Escape' && (mode === 'match' || mode === 'pauza')) { mode === 'match' ? pause() : go(); return; }
    if (mode !== 'match') return;
    keys[e.code] = true;
    if (e.code === 'KeyJ') { edge.pass = true; inp.aimOn = false; }
    if (e.code === 'KeyK') inp.aimOn = false;
    if (e.code === 'KeyE' || e.code === 'KeyL') edge.through = true;
    if (e.code === 'KeyF') edge.tackle = true;
    if (e.code === 'KeyQ') edge.scan = true;
    if (e.code === 'KeyV') camMode = 1 - camMode;
    if (e.code === 'KeyM') { sound = !sound; toast(sound ? 'Ovoz yoqildi' : "Ovoz o'chirildi"); }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  cv.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; inp.aimOn = true; });
  let rDown = false;
  window.addEventListener('mousedown', (e) => { if (mode !== 'match') return; mouse.x = e.clientX; mouse.y = e.clientY; inp.aimOn = true; if (e.button === 0) mouse.l = true; if (e.button === 2) { edge.pass = true; rDown = true; } });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = false; });
  // ba'zi brauzer va sensorli panellar o'ng bosishni faqat contextmenu sifatida yuboradi
  window.addEventListener('contextmenu', (e) => { if (mode === 'match') { e.preventDefault(); if (!rDown) edge.pass = true; } rDown = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = false; if (mode === 'match' && performance.now() - fsT > 800) pause(); });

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
    let sprint = k.ShiftLeft || k.ShiftRight, shield = k.Space, shoot = mouse.l || k.KeyK, fast = k.Tab || k.KeyT;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((q) => q && q.connected) : null;
    if (gp) {
      const B = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (hyp(ax, ay) > 0.22) { mx = -ay; my = ax; inp.aimOn = false; }
      const hit = (i) => { const n = B(i), r = n && !pad[i]; pad[i] = n; if (r) inp.aimOn = false; return r; };
      if (hit(0)) edge.pass = true; if (hit(3)) edge.through = true; if (hit(2)) edge.tackle = true; if (hit(4)) edge.scan = true;
      if (hit(9)) pause();
      if (B(1)) { shoot = true; inp.aimOn = false; }
      sprint = sprint || B(7); shield = shield || B(6); fast = fast || B(12);
    }
    cur = { mx, my, sprint, shield, shoot, fast };
  }

  /* ---------- Ovoz ---------- */

  let ac = null, noise = null;
  function audio() {
    if (ac || !(window.AudioContext || window.webkitAudioContext)) return;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function thump(f, v, len) {
    if (!ac || !sound) return;
    const o = ac.createOscillator(), q = ac.createGain(), n = ac.currentTime;
    o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * 0.4, n + len);
    q.gain.setValueAtTime(v, n); q.gain.exponentialRampToValueAtTime(0.001, n + len);
    o.connect(q).connect(ac.destination); o.start(n); o.stop(n + len);
  }
  function hiss(freq, v, len, rise) {
    if (!ac || !sound) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), q = ac.createGain(), n = ac.currentTime;
    s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    q.gain.setValueAtTime(0.001, n); q.gain.linearRampToValueAtTime(v, n + (rise || 0.01)); q.gain.exponentialRampToValueAtTime(0.001, n + len);
    s.connect(f).connect(q).connect(ac.destination); s.start(n); s.stop(n + len);
  }
  function whistle(n) {
    if (!ac || !sound) return;
    for (let i = 0; i < n; i++) {
      const o = ac.createOscillator(), q = ac.createGain(), a = ac.currentTime + i * 0.28;
      o.type = 'square'; o.frequency.value = 2350; q.gain.setValueAtTime(0.03, a); q.gain.setValueAtTime(0.03, a + 0.17); q.gain.linearRampToValueAtTime(0, a + 0.2);
      o.connect(q).connect(ac.destination); o.start(a); o.stop(a + 0.21);
    }
  }

  /* ---------- HUD ---------- */

  const fmt = (v, d) => v.toFixed(d === undefined ? 1 : d).replace('.', ',').replace('-', '−');
  const TASK = {
    joy: "Bo'sh joyni oling", qarshi: 'Qarshi hujum! Oldinga', yoriq: 'Himoya orqasiga yuguring!', burchak: 'Jarima maydoniga kiring', ofsayd: 'Ofsayddasiz, orqaga qayting',
    bosim: 'Bosim qiling', ushla: 'Raqibingizni ushlang', yop: "Pas yo'lini yoping", shakl: 'Joyingizni saqlang', boshtop: "To'pga birinchi yeting", qabul: 'Pas sizga kelyapti',
  };
  const HINT = {
    joy: "Keskin burilish qo'riqchini ortda qoldiradi", qarshi: 'E: "orqaga tashla!"', yoriq: 'Shift bilan hozir, sherik pasga tayyor', burchak: "To'p havodan keladi, chap tugma: bosh bilan zarba", ofsayd: "Qizil chiziqdan beriga o'ting, aks holda pas bekor bo'ladi",
    bosim: "Probelni bosib turing: to'pni o'zi tortib oladi", ushla: "Probelni bosib turing: ushlaydi, to'p kelsa o'zi oladi", yop: "To'p bilan belgilangan raqib orasida turing yoki Probelni bosib turing", shakl: '', boshtop: '', qabul: "Yashil doira: to'p shu yerga keladi",
  };
  const SET = { aut: 'Aut', burchak: "Burchak to'pi", darvoza: 'Darvozadan zarba', jarima: 'Jarima zarbasi' };
  let taskTxt = '', taskT = 0, farT = 0;
  function toast(text, v) {
    const li = document.createElement('li');
    li.textContent = v === undefined ? text : `${text} ${v > 0 ? '+' : ''}${fmt(v, Math.abs(v * 10 - Math.round(v * 10)) > 0.01 ? 2 : 1)}`;
    if (v !== undefined) li.className = v > 0 ? 'plus' : 'minus';
    $('xabar').prepend(li);
    while ($('xabar').children.length > 4) $('xabar').lastChild.remove();
    setTimeout(() => { li.style.opacity = 0; }, 2600); setTimeout(() => li.remove(), 3100);
  }
  let bigGoal = false;
  function big(txt, sec) { bigGoal = m.phase === 'goal'; $('katta').textContent = txt; $('katta').hidden = false; bigT = sec; }

  function hud(dt) {
    const u = m.P[m.u], left = Math.max(0, m.o.half * m.half - m.clock);
    $('g0').textContent = m.score[0]; $('g1').textContent = m.score[1];
    $('vaqt').textContent = `${m.half}-b ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    $('nafas').style.transform = `scaleX(${u.N / 100})`; $('zaxira').style.transform = `scaleX(${u.Z / 100})`;
    $('rey').textContent = fmt(m.us.rating);
    $('tez').hidden = !ff;
    farT = farBall() ? farT + dt : 0;
    if (bigT > 0 && ((bigT -= dt) <= 0 || (bigGoal && m.phase !== 'goal'))) { bigT = 0; $('katta').hidden = true; }
    let k = m.b.owner === m.u ? 'top' : m.b.owner < 0 && m.b.passTo === m.u ? 'qabul' : m.zone.kind, a, b;
    if (k === 'top') { a = "To'p sizda"; b = "Sichqoncha: chap tugma zarba, o'ng tugma pas"; }
    else {
      a = TASK[k] || ''; b = HINT[k] || '';
      if (m.auto && b && m.ctrl === 1) { b = k === 'bosim' ? "Yaqinlashyapti, payti kelganda o'zi tortib oladi" : "Probel ishlayapti: to'p kelsa, o'zi olishga harakat qiladi"; k += 'A'; }
      if ((k === 'joy' || k === 'qarshi') && m.b.owner >= 0) {
        const o = m.P[m.b.owner];
        if (k === 'joy' && farBall() && farT > 4) { b = "To'p uzoqda. Tab ni bosib tursangiz vaqt ×3 tezlashadi"; k = 'uzoq'; }
        if (S.isOpen(m)) { a = "Ochiqsiz: to'p so'rang"; b = "Sichqonchaning o'ng tugmasini bosing"; k = 'ochiq'; }
        if (m.req && o.team === 0 && m.t - m.req.t < S.REQT[m.o.diff]) { a = "So'rovingiz eshitildi"; b = "Chiziq yashil bo'lishi bilan pas keladi"; k = 'soradi'; }
      }
    }
    taskT += dt;
    if (k !== taskTxt && (taskT > 0.35 || k === 'qabul' || k === 'top' || k === 'yoriq')) {
      taskTxt = k; taskT = 0;
      $('vazifa').textContent = a; $('vazifa').hidden = !a;
      if (b) { const s = document.createElement('small'); s.textContent = b; $('vazifa').append(s); }
    }
  }

  function events() {
    for (const e of m.ev) {
      if (mode === 'menyu') continue;
      if (e.k === 'kick') thump(e.v > 14 ? 130 : 190, e.v > 14 ? 0.5 : 0.22, 0.12);
      else if (e.k === 'touch') { if (e.i === m.u) thump(230, 0.05, 0.05); }
      else if (e.k === 'set') { if (e.kind !== 'jarima') toast(`${SET[e.kind]}: ${e.team ? 'raqib' : 'biz'}`); if (e.kind !== 'aut') whistle(1); }
      else if (e.k === 'ofsayd') big(e.p === m.u ? 'Ofsayd! Erta yugurdingiz' : e.team ? 'Raqib ofsaydda' : 'Ofsayd', 1.3);
      else if (e.k === 'yugur') { thump(990, 0.14, 0.1); setTimeout(() => thump(1320, 0.14, 0.12), 90); }
      else if (e.k === 'wall') { thump(90, Math.min(0.35, e.v * 0.025), 0.16); hiss(700, Math.min(0.12, e.v * 0.01), 0.12); }
      else if (e.k === 'tackle') hiss(420, 0.08, 0.14);
      else if (e.k === 'save') { hiss(500, 0.16, 0.3); if (e.team === 0) big('Seyv!', 0.8); }
      else if (e.k === 'sizga') { thump(620, 0.16, 0.12); if (m.o.diff === 0 && slowT <= 0) slowT = 0.5; }
      else if (e.k === 'raqibda') toast("To'p raqibda, avval qaytarib oling");
      else if (e.k === 'rate') toast(e.text, e.v);
      else if (e.k === 'mine') { if (m.t - m.scanT < 2.2 && m.o.diff < 2) slowT = 0.7; }
      else if (e.k === 'goal') {
        hiss(e.team ? 500 : 900, e.team ? 0.12 : 0.3, 2, 0.12); whistle(1);
        big(e.team ? 'Gol yedik' : e.by === m.u ? 'GOL! Siz urdingiz' : e.assist === m.u ? 'GOL! Sizning pasingizdan' : 'GOL!', 2.1);
      }
    }
    m.ev.length = 0;
  }

  /* ---------- Sikl ---------- */

  // Tezlatish faqat to'p uzoq va sizga zudlik bilan ish yo'q paytda
  function farBall() {
    const u = m.P[m.u], b = m.b, d = hyp(b.x - u.x, b.y - u.y);
    if (m.phase === 'goal' || m.phase === 'set') return true;
    return d > (ff ? 19 : 24) && b.owner !== m.u && b.passTo !== m.u && !['bosim', 'yoriq', 'qabul', 'boshtop'].includes(m.zone.kind);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    rawDt = Math.min(1, (now - last) / 1000 || 0); last = now;
    const dt = Math.min(0.05, rawDt);
    if (m) tick(dt);
  }
  function tick(dt) {
    t += dt;
    let al = 1;
    if (mode === 'match' || mode === 'menyu') {
      let k = 1;
      if (mode === 'match') {
        readInput();
        ff = !!cur.fast && farBall();
        if (ff) { k = 3; ffTime += dt; }
        if (slowT > 0) { slowT -= dt; k = 0.45; }
        realTime += rawDt || dt; frames++;
      }
      acc += dt * k;
      let n = 0;
      while (acc >= DT && n++ < 14) {
        acc -= DT;
        S.step(m, mode === 'match' ? Object.assign({ pass: edge.pass, through: edge.through, tackle: edge.tackle, scan: edge.scan, aim: inp.aimOn ? ground(mouse.x, mouse.y) : null }, cur) : null);
        edge.pass = edge.through = edge.tackle = edge.scan = false;
      }
      if (n >= 14) acc = 0;
      al = clamp(acc / DT, 0, 1);
      if (mode === 'match') {
        if (m.phase === 'half') { events(); halftime(); }
        else if (m.phase === 'end') { events(); finish(); }
      } else if (m.phase === 'end') attract();
    }
    draw(al, dt);
    events();
    if (mode === 'match') hud(dt);
  }

  /* ---------- Ekranlar ---------- */

  function show(id) { for (const k of ['bosh', 'tanaffus', 'yakun']) $(k).hidden = k !== id; $('hud').hidden = !!id && id !== 'tanaffus'; if (id) $(id).scrollTop = 0; }
  function attract() { m = S.createMatch({ seed: (Math.random() * 1e9) | 0, user: false, auto: true, half: 600 }); }
  function start() {
    audio();
    if (ac && ac.state === 'suspended') ac.resume();
    for (const k in keys) keys[k] = false;
    mouse.l = false; edge.pass = edge.through = edge.tackle = edge.scan = false; bigT = 0;
    m = S.createMatch({ seed: (Math.random() * 1e9) | 0, role: opts.role, rel: +opts.rel, energy: +opts.energy, diff: +opts.diff, half: +opts.half });
    zoneV = { x: m.zone.x, y: m.zone.y }; trail = []; acc = 0; slowT = 0; ffTime = 0; realTime = 0; frames = 0; laneV = 1; answers = {}; taskTxt = ''; taskT = 1; farT = 0; $('vazifa').hidden = true; streak++;
    $('xabar').textContent = ''; $('izoh').value = ''; $('katta').hidden = true;
    const u = m.P[m.u]; cam.x = u.x - 26; cam.y = u.y; cam.h = 14; cam.pitch = 0.45;
    mode = 'match'; show(null); whistle(1);
    toast('Topshiriq: ' + m.task.text);
    if (document.activeElement) document.activeElement.blur();
  }
  function pause() {
    mode = 'pauza'; $('davom').textContent = 'Davom etish'; $('tSarlavha').textContent = 'Tanaffusda'; $('tHisob').textContent = m.score.join(':');
    $('tMatn').textContent = "Match to'xtatildi."; $('chiqish').textContent = 'Matchni tugatish'; show('tanaffus'); $('davom').focus();
  }
  function go() { if (m.phase === 'half') { S.resume(m); whistle(1); } acc = 0; mode = 'match'; show(null); if (document.activeElement) document.activeElement.blur(); }
  function halftime() {
    mode = 'pauza'; whistle(2);
    const u = m.us, z = u.inZone / Math.max(1, u.off);
    $('tSarlavha').textContent = "Yarmi o'ynaldi, yana bitta bo'lim bor"; $('tHisob').textContent = m.score.join(':');
    $('tMatn').textContent = 'Murabbiy: ' + (m.task.ok ? "topshiriqni bajardingiz, zo'r. " : m.task.id === 'zona' ? `to'psiz vaqtning ${Math.round(z * 100)}% ini zonada o'tkazdingiz, maqsad 50%. ` : `topshiriq: ${m.task.done}/${m.task.need}. `) +
      (z < 0.3 ? "Joyingizni tez-tez tashlab ketyapsiz, zonaga qarang." : u.offside > 1 ? 'Ofsaydga tez-tez tushyapsiz, sherik tepganda chiziqdan beride bo\'ling.' : u.touches < 4 ? "Ko'proq bo'sh joyga chiqing va to'p so'rang." : u.losses > u.wins + 2 ? "To'pni ko'p yo'qotyapsiz, oldinroq pas bering." : 'Shu zaylda davom eting.');
    $('chiqish').textContent = 'Shu yerda tugatish'; $('davom').textContent = "Ikkinchi bo'limni boshlash"; show('tanaffus'); $('davom').focus();
  }
  function row(tb, cells) { const tr = tb.insertRow(); for (const c of cells) tr.insertCell().textContent = c; }
  function gaps() {
    const a = m.us.touchTimes, all = [0, ...a, m.clock]; let mx = 0;
    for (let i = 1; i < all.length; i++) mx = Math.max(mx, all[i] - all[i - 1]);
    return { avg: a.length ? m.clock / a.length : m.clock, max: mx };
  }
  function finish() {
    mode = 'yakun'; whistle(3);
    const full = m.phase === 'end', u = m.us, [a, b] = m.score, q = gaps(), off = (100 * u.off) / Math.max(1, u.off + u.onBall);
    $('sababQator').hidden = full;
    $('yNatija').textContent = !full ? "Match oxirigacha o'ynalmadi" : a > b ? "G'alaba" : a === b ? 'Durang' : "Mag'lubiyat";
    $('yHisob').textContent = `${a}:${b}`; $('yRey').textContent = fmt(u.rating);
    const lg = $('yLog'); lg.textContent = '';
    row(lg, ["Boshlang'ich", '6,0']);
    const lgs = u.log.sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
    if (lgs.length > 6) { const q = lgs.splice(5); lgs.push({ text: 'Boshqalar', v: q.reduce((s, r) => s + r.v, 0), n: 1 }); } // jadval ekranga sig'sin
    for (const r of lgs) row(lg, [r.text + (r.n > 1 ? ` (${r.n} marta)` : ''), (r.v > 0 ? '+' : '') + fmt(r.v, Math.abs(r.v * 10 % 1) > 0.01 && Math.abs(r.v * 10 % 1) < 0.99 ? 2 : 1)]);
    const st = $('yStat'); st.textContent = '';
    m.rep = [
      ["O'ynalgan vaqt", `${m.clock.toFixed(0)} / ${m.o.half * 2} soniya`],
      ["To'psiz o'tgan vaqt", `${off.toFixed(0)}%`],
      ["To'pga teginish", u.touches ? `${u.touches} marta, o'rtacha har ${q.avg.toFixed(0)} soniyada` : 'bir marta ham emas'],
      ['Sizga berilgan pas / yetib kelgani', `${u.passIn} / ${u.passGot}`],
      ["Eng uzoq to'psiz qolgan payt", `${q.max.toFixed(0)} soniya`],
      ["To'p so'radingiz / keldi", `${u.req} / ${u.reqOk}`],
      ['Ideal zonada', `${((100 * u.inZone) / Math.max(1, u.off)).toFixed(0)}%`],
      ["To'pni qaytarib olish / yo'qotish", `${u.wins} / ${u.losses}`],
      ['Himoya orqasiga: signal / yugurish', `${u.cues} / ${u.runs}`],
      ['Ofsayd', `${u.offside} marta`],
      ["Pas yo'lini yopish / joy ochish", `${u.closed} / ${u.decoy}`],
      ["To'psiz paytda qimirlamay turgan", `${((100 * u.idle) / Math.max(1, u.off)).toFixed(0)}%`],
      ['Atrofga qarash', `${u.scans} marta`],
      ['Tezlatilgan vaqt', `${ffTime.toFixed(0)} soniya`],
      ['Kadr tezligi', `${(frames / Math.max(0.1, realTime)).toFixed(0)} FPS`],
    ];
    for (const r of m.rep) row(st, r);
    // nusxalash tugmasi javobdan keyin chiqadi: javobning o'zi natijani nusxalaydi
    $('nusxa').hidden = true; $('nusxa').textContent = 'Yana nusxalash'; $('nIzoh').textContent = "Yuqoridagi savolga javob bossangiz, natija o'zi nusxalanadi.";
    document.querySelectorAll('[data-q] input').forEach((i) => { i.checked = false; });
    save(); show('yakun'); $('yNatija').tabIndex = -1; $('yNatija').focus({ preventScroll: true });
  }
  function report() {
    const names = { ...(m.phase === 'end' ? {} : { sabab: "Nega to'xtatdi" }), qiziq: "To'psiz o'ynash", top: "To'p yetarli keldimi", sherik: 'Sheriklar' };
    return [`OWFootball 11x11 sinov, ${streak}-match (${opts.role}, qiyinlik ${['oson', "o'rta", 'qiyin'][+opts.diff]}, munosabat ${opts.rel}, energiya ${opts.energy}, zona ${opts.zona === '0' ? 'yashirin' : "ko'rinadi"})`,
      `Hisob ${m.score.join(':')}, reyting ${fmt(m.us.rating)}, gol ${m.us.goals}, golli pas ${m.us.assists}`,
      ...m.rep.map((r) => `${r[0]}: ${r[1]}`), ...Object.keys(names).map((k) => `${names[k]}: ${answers[k] || '-'}`),
      `Izoh: ${$('izoh').value.trim() || '-'}`].join('\n');
  }
  // Har match yakunida yoziladi, javob berilganda oxirgi yozuv yangilanadi (update)
  function save(update) {
    const r = report();
    if (update) hist[hist.length - 1] = r; else hist.push(r);
    try {
      const a = JSON.parse(localStorage.getItem('owf11x11') || '[]');
      if (update) a.pop();
      a.push({ d: new Date().toISOString(), r });
      localStorage.setItem('owf11x11', JSON.stringify(a.slice(-50)));
    } catch (e) { /* saqlash imkoni yo'q */ }
  }

  const Q = { sabab: ['Zerikdim', 'Nima qilishni bilmadim', "To'p kelmadi", 'Boshqaruv qiyin', 'Sekin ishladi', 'Shunchaki sinadim'], qiziq: ['Qiziq', "O'rtacha", 'Zerikarli'], top: ['Kam', 'Yetarli', "Ko'p"], sherik: ['Yomon', "O'rtacha", 'Yaxshi'] };
  document.querySelectorAll('[data-q]').forEach((box) => {
    const k = box.dataset.q;
    for (const v of Q[k]) {
      const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
      i.type = 'radio'; i.name = 'q_' + k; i.value = v; s.textContent = v; l.append(i, s); box.append(l);
      i.addEventListener('change', () => { answers[k] = v; save(true); if (answers.qiziq) { $('nusxa').hidden = false; copy(); } });
    }
  });
  $('izoh').addEventListener('input', () => { save(true); $('nusxa').textContent = 'Yana nusxalash'; $('nIzoh').textContent = answers.qiziq ? "Izohni yozib bo'lgach, \"Yana nusxalash\"ni bosing." : "Yuqoridagi savolga javob bossangiz, izoh ham birga nusxalanadi."; });
  $('soz').addEventListener('submit', (e) => { e.preventDefault(); opts = Object.fromEntries(new FormData(e.target)); fullscreen(); start(); });
  $('davom').addEventListener('click', () => { fullscreen(); go(); });
  $('chiqish').addEventListener('click', finish);
  $('yana').addEventListener('click', () => { fullscreen(); start(); });
  $('menyu').addEventListener('click', () => { mode = 'menyu'; attract(); show('bosh'); });
  async function copy() {
    const txt = hist.join('\n\n'); let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
      const a = document.createElement('textarea'), f = document.activeElement; a.value = txt; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove();
      if (f) f.focus({ preventScroll: true });
    }
    $('nusxa').textContent = ok ? 'Nusxalandi' : "Nusxalab bo'lmadi";
    $('nIzoh').textContent = ok ? `Natija nusxalandi. ${document.fullscreenElement ? "Esc bosib to'liq ekrandan chiqing va" : 'Endi'} uni menga yuboring (Ctrl+V).` : 'Brauzer nusxalashga ruxsat bermadi. Tugmani yana bir marta bosing.';
  }
  $('nusxa').addEventListener('click', copy);

  attract(); show('bosh');
  cam.x = -30; cam.h = 14; cam.pitch = 0.42; cs = Math.cos(cam.pitch); sn = Math.sin(cam.pitch);
  requestAnimationFrame(frame);
  window.OWF = { get m() { return m; }, get mode() { return mode; }, get ff() { return ff; }, get slow() { return slowT; }, ground, proj, cam, tick, report };
})();
