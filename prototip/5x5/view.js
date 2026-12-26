/* OWFootball 5x5 sinov: ko'rinish, boshqaruv, ovoz va hisobot. Match mantig'i sim.js da. */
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
  let trail = [], zoneV = { x: 0, y: 0 }, bigT = 0, answers = {}, streak = 0, laneV = 1, frames = 0, drilled = false, rawDt = 0;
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

  function camera(dt) {
    const b = m.b, u = m.u >= 0 ? m.P[m.u] : null;
    let tx, ty, th, tp;
    const aspect = VW / VH;
    cam.F = VH * (aspect > 1.3 ? 0.98 : 0.8);
    const wide = VW / 2 / cam.F;
    if (!u) { tx = -L - 13; ty = b.y * 0.15; th = 15; tp = 0.5; }
    else {
      const sep = Math.abs(u.y - b.y), hi = camMode === 1;
      const k = 0.18 + 0.34 * clamp((sep - 7) / 10, 0, 1);
      ty = u.y + (b.y - u.y) * k;
      const half = Math.max(Math.abs(u.y - ty), Math.abs(b.y - ty)) + 1.8;
      const dist = Math.max(hi ? 15 : 10.5, half / wide / 0.9);
      const back = clamp((u.x - b.x) / 14, 0, 1.4);
      tx = Math.min(u.x - dist, b.x - (hi ? 9 : 6.5));
      th = (hi ? 17 : 6.4) + back * (hi ? 2 : 4.2);
      tp = (hi ? 0.8 : 0.37) + back * (hi ? 0 : 0.1);
    }
    const r = Math.min(1, dt * (mode === 'match' ? 5 : 2));
    cam.x += (tx - cam.x) * r; cam.y += (ty - cam.y) * r; cam.h += (th - cam.h) * r; cam.pitch += (tp - cam.pitch) * r;
    cs = Math.cos(cam.pitch); sn = Math.sin(cam.pitch);
  }

  /* ---------- Sahna ---------- */

  const rnd = (() => { let a = 77; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
  const HOUSES = [], TREES = [], PEAKS = [];
  for (let y = -70; y < 70;) { const w = 7 + rnd() * 9; HOUSES.push({ y, w, x: 33 + rnd() * 10, h: 3.2 + rnd() * 4.2, c: ['#5a3b41', '#6a4643', '#4c3a4a', '#73504a'][(rnd() * 4) | 0], win: rnd() }); y += w + rnd() * 3; }
  for (let i = 0; i < 26; i++) TREES.push({ y: -75 + i * 6 + rnd() * 4, x: 30 + rnd() * 9, h: 9 + rnd() * 7 });
  for (let i = 0; i <= 40; i++) PEAKS.push([-420 + i * 21, 10 + Math.abs(Math.sin(i * 1.7) * 13) + rnd() * 9]);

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
    // maydon
    poly([[-L - 2.4, -W - 2.4], [L + 2.4, -W - 2.4], [L + 2.4, W + 2.4], [-L - 2.4, W + 2.4]], '#5b4745');
    for (let i = 0; i < 11; i++) { const x = -L + i * 4; poly([[x, -W], [x + 4.02, -W], [x + 4.02, W], [x, W]], i % 2 ? C.yer1 : C.yer2); }
    const ln = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, n = hyp(dx, dy), a = (-dy / n) * 0.06, b = (dx / n) * 0.06; poly([[x0 + a, y0 + b], [x1 + a, y1 + b], [x1 - a, y1 - b], [x0 - a, y0 - b]], C.chiziq); };
    ln(0, -W, 0, W);
    disc(0, 0, 3.2, null, C.chiziq, 2); disc(0, 0, 0.18, C.chiziq);
    for (const s of [-1, 1]) { ln(s * L, -6, s * (L - 6), -6); ln(s * L, 6, s * (L - 6), 6); ln(s * (L - 6), -6, s * (L - 6), 6); }
    // bortlar
    const board = (x0, y0, x1, y1, a) => {
      g.globalAlpha = a;
      poly([[x0, y0, 0], [x1, y1, 0], [x1, y1, 1.1], [x0, y0, 1.1]], C.anorT);
      poly([[x0, y0, 1.02], [x1, y1, 1.02], [x1, y1, 1.16], [x0, y0, 1.16]], C.zar);
      g.globalAlpha = 1;
      for (const z of [1.9, 2.7, 3.5]) seg(x0, y0, z, x1, y1, z, `rgba(240,230,210,${0.2 * a})`, 1);
    };
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) {
      const x = -L + i * 4;
      board(x, s * W, x + 4, s * W, 1); seg(x, s * W, 1.1, x, s * W, 3.5, 'rgba(240,230,210,.35)', 1.5);
    }
    board(L, -W, L, -GW, 1); board(L, GW, L, W, 1);
    goalFrame(1, 1);
  }
  function nearWall() { // kamera oldidagi devor shaffof
    if (cam.x > -L - 1) return;
    g.globalAlpha = 0.28;
    for (const [a, b] of [[-W, -GW], [GW, W]]) poly([[-L, a, 0], [-L, b, 0], [-L, b, 1.1], [-L, a, 1.1]], C.anorT);
    g.globalAlpha = 1;
    goalFrame(-1, 0.75);
  }
  function goalFrame(s, a) {
    const x = s * L, bx = s * (L + 1.3), net = `rgba(245,240,228,${0.26 * a})`;
    for (let i = 0; i <= 8; i++) { const y = -GW + (i * GW) / 4; seg(x, y, GH, bx, y, GH * 0.75, net, 1); seg(bx, y, 0, bx, y, GH * 0.75, net, 1); }
    for (let i = 0; i <= 4; i++) { const z = (i * GH * 0.75) / 4; seg(bx, -GW, z, bx, GW, z, net, 1); for (const q of [-1, 1]) seg(x, q * GW, z * 1.33, bx, q * GW, z, net, 1); }
    const p = proj(x, 0, 0), w = p ? Math.max(2, p.s * 0.11) : 2, col = `rgba(255,255,255,${a})`;
    seg(x, -GW, 0, x, -GW, GH, col, w); seg(x, GW, 0, x, GW, GH, col, w); seg(x, -GW - 0.03, GH, x, GW + 0.03, GH, col, w);
  }

  /* ---------- Futbolchilar ---------- */

  function player(p, x, y, dt) {
    const a = proj(x, y, 0);
    if (!a || a.X < -200 || a.X > VW + 200) return;
    const s = a.s, sp = hyp(p.vx, p.vy), me = p.i === m.u;
    p.anim = (p.anim || p.i) + dt * (2.5 + sp * 1.9) * (sp > 0.4 ? 1 : 0);
    const sw = sp > 0.4 ? Math.sin(p.anim) : 0, amp = clamp(sp / 7, 0, 1);
    const gk = p.role === 'dv';
    const shirt = gk ? (p.team ? '#7a5bb5' : '#e6a52c') : p.team ? C.oq : C.anor;
    const shorts = p.team ? C.kok : '#f3ead9', sock = p.team ? C.oq : C.anor, skin = C.teri[(p.i * 7) % 5];
    disc(x - 0.12, y + 0.1, 0.42, 'rgba(8,16,24,.38)');
    g.save(); g.translate(a.X, a.Y); g.scale(s, s);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const dive = p.dive || (gk && m.t - p.diveT < 0.35);
    if (dive) { g.translate(0, -0.35); g.rotate(clamp(p.vy, -1, 1) * 1.25); g.translate(0, 0.35); }
    else if (p.stun > 0) g.rotate((p.i % 2 ? 1 : -1) * 0.3 * Math.min(1, p.stun * 4));
    else g.rotate(clamp(p.vy * 0.022, -0.16, 0.16));
    const side = p.fy, away = p.fx;
    // oyoqlar
    for (const q of [-1, 1]) {
      const st = sw * q * amp, fx = q * 0.1 * Math.abs(away) + st * 0.42 * side, lift = Math.max(0, st) * 0.22 + (Math.abs(away) > 0.5 ? Math.max(0, -st) * 0.16 : 0);
      g.strokeStyle = skin; g.lineWidth = 0.13; g.beginPath(); g.moveTo(q * 0.09, -0.82); g.lineTo(q * 0.1 + fx * 0.4, -0.45 - lift * 0.5); g.stroke();
      g.strokeStyle = sock; g.lineWidth = 0.125; g.beginPath(); g.moveTo(q * 0.1 + fx * 0.4, -0.43 - lift * 0.5); g.lineTo(q * 0.1 + fx, -0.09 - lift); g.stroke();
      g.strokeStyle = '#20222c'; g.lineWidth = 0.12; g.beginPath(); g.moveTo(q * 0.1 + fx, -0.05 - lift); g.lineTo(q * 0.1 + fx + side * 0.1, -0.05 - lift); g.stroke();
    }
    g.fillStyle = shorts; g.beginPath(); g.roundRect(-0.21, -0.98, 0.42, 0.29, 0.07); g.fill();
    // qo'llar
    g.strokeStyle = gk ? shirt : skin; g.lineWidth = 0.1;
    for (const q of [-1, 1]) {
      g.beginPath(); g.moveTo(q * 0.25, -1.36);
      if (dive) g.lineTo(q * 0.16, -2.0); else g.lineTo(q * 0.34 - sw * q * amp * 0.26 * side, -1.0 - Math.max(0, sw * q) * 0.14 * amp);
      g.stroke();
    }
    g.fillStyle = shirt; g.beginPath(); g.moveTo(-0.27, -1.47); g.quadraticCurveTo(0, -1.54, 0.27, -1.47); g.lineTo(0.21, -0.88); g.lineTo(-0.21, -0.88); g.closePath(); g.fill();
    if (away > 0.2 && !gk) { g.fillStyle = p.team ? C.kok : '#fff'; g.font = '700 .34px Bahnschrift, sans-serif'; g.textAlign = 'center'; g.fillText(String(p.team ? p.i - 3 : me ? 10 : p.i + 2), 0, -1.08); }
    // bosh
    g.fillStyle = skin; g.beginPath(); g.arc(side * 0.04, -1.66, 0.155, 0, 7); g.fill();
    g.fillStyle = p.i % 3 === 1 ? '#3b2a20' : '#1d1a1e'; g.beginPath();
    if (away > 0.2) g.arc(side * 0.04, -1.68, 0.16, Math.PI * 0.95, Math.PI * 2.05); else g.arc(side * 0.04 - side * 0.03, -1.7, 0.155, Math.PI * 1.05, Math.PI * 1.95);
    g.fill();
    g.restore();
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
    for (let i = 0; i < trail.length; i++) { const q = trail[i], a = proj(q[0], q[1], q[2] + 0.12); if (a) { g.fillStyle = `rgba(255,244,214,${0.05 + 0.02 * i})`; g.beginPath(); g.arc(a.X, a.Y, a.s * 0.12, 0, 7); g.fill(); } }
    const a = proj(x, y, z + 0.15); if (!a) return;
    const r = Math.max(4 * K, a.s * 0.16);
    g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(a.X, a.Y, r, 0, 7); g.fill();
    g.save(); g.clip(); g.fillStyle = '#23283a'; const o = (x + y) * 2.2;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(a.X + Math.cos(o + i * 2.1) * r * 0.62, a.Y + Math.sin(o + i * 2.1) * r * 0.62, r * 0.27, 0, 7); g.fill(); }
    g.restore();
  }

  /* ---------- O'yinchiga yordamchi belgilar ---------- */

  function guides(x, y) {
    const u = m.P[m.u], z = m.zone, mine = m.b.owner === m.u;
    disc(x, y, 0.62, 'rgba(255,201,77,.16)', 'rgba(20,26,43,.6)', 5);
    disc(x, y, 0.62, null, C.zar, 3, -Math.PI, -Math.PI + (Math.PI * 2 * u.N) / 100);
    if (opts.zona !== '0' && !mine && m.phase === 'play' && z.kind !== 'boshtop' && z.kind !== 'qabul') {
      const def = z.kind === 'bosim' || z.kind === 'ushla', c = def ? '238,241,245' : '255,201,77';
      const d = hyp(zoneV.x - x, zoneV.y - y), pulse = 0.5 + 0.5 * Math.sin(t * 4);
      if (z.kind !== 'bosim') disc(zoneV.x, zoneV.y, 2.2, `rgba(${c},${d < 2.6 ? 0.1 : 0.2 + pulse * 0.1})`, `rgba(${c},.85)`, 2);
      if (d > 3.2) {
        const ax = (zoneV.x - x) / d, ay = (zoneV.y - y) / d;
        for (let i = 0; i < 3; i++) {
          const q = 1.2 + i * 0.55, k = 0.28;
          poly([[x + ax * (q + 0.35), y + ay * (q + 0.35), 0.03], [x + ax * q - ay * k, y + ay * q + ax * k, 0.03], [x + ax * (q + 0.12), y + ay * (q + 0.12), 0.03], [x + ax * q + ay * k, y + ay * q - ax * k, 0.03]], `rgba(${c},${0.95 - i * 0.25})`);
        }
      }
    }
    if (opts.zona !== '0' && m.phase === 'play') {
      const b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null, pulse = 0.5 + 0.5 * Math.sin(t * 9);
      if (o && o.team === 0 && !mine) {
        // to'p egasidan sizgacha pas yo'li: yashil ochiq, qizil yopiq
        laneV += (S.laneToUser(m) - laneV) * 0.2;
        g.globalAlpha = 0.75; seg(m.b.x, m.b.y, 0.04, x, y, 0.04, laneV > 0.65 ? '#7fe3a1' : laneV > 0.35 ? C.zar : '#ff7a6b', 3); g.globalAlpha = 1;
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

  function radar() {
    if (m.t - m.scanT > 1.6) return;
    const k = 5 * K, w = L * 2 * k, h = W * 2 * k, X = VW - h - 24 * K, Y = VH - w - 24 * K;
    g.fillStyle = 'rgba(20,26,43,.82)'; g.fillRect(X - 6, Y - 6, h + 12, w + 12);
    g.strokeStyle = 'rgba(239,229,205,.5)'; g.lineWidth = 1; g.strokeRect(X, Y, h, w); g.beginPath(); g.moveTo(X, Y + w / 2); g.lineTo(X + h, Y + w / 2); g.stroke();
    const at = (x, y) => [X + (y + W) * k, Y + (L - x) * k];
    for (const p of m.P) { const q = at(p.x, p.y); g.fillStyle = p.i === m.u ? C.zar : p.team ? C.oq : C.anor; g.beginPath(); g.arc(q[0], q[1], (p.i === m.u ? 6 : 4.5) * K, 0, 7); g.fill(); }
    const q = at(m.b.x, m.b.y); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.beginPath(); g.arc(q[0], q[1], 3 * K, 0, 7); g.fill(); g.stroke();
  }

  function draw(al, dt) {
    const lerp = (a, b) => a + (b - a) * al, b = m.b;
    camera(dt);
    g.clearRect(0, 0, VW, VH);
    scene();
    zoneV.x += (m.zone.x - zoneV.x) * Math.min(1, dt * 7); zoneV.y += (m.zone.y - zoneV.y) * Math.min(1, dt * 7);
    const pos = m.P.map((p) => [lerp(p.px, p.x), lerp(p.py, p.y)]);
    if (m.u >= 0 && mode !== 'menyu') guides(pos[m.u][0], pos[m.u][1]);
    const bx = lerp(b.px, b.x), by = lerp(b.py, b.y), bz = lerp(b.pz, b.z);
    const list = m.P.map((p, i) => ({ x: pos[i][0], f: () => player(p, pos[i][0], pos[i][1], dt) }));
    list.push({ x: bx - 0.02, f: () => ballDraw(bx, by, bz) });
    list.sort((p, q) => q.x - p.x);
    for (const o of list) o.f();
    // to'p sizning tanangiz ortida qolsa ham ko'rinib tursin
    if (m.u >= 0 && mode !== 'menyu' && bx > pos[m.u][0] && hyp(bx - pos[m.u][0], by - pos[m.u][1]) < 2.4) ballDraw(bx, by, bz);
    nearWall();
    if (mode === 'match') radar();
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
    if (m.mashq && e.code === 'Enter') { e.preventDefault(); real(); return; }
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
  const TASK = { joy: "Bo'sh joyni oling", qarshi: 'Qarshi hujum! Oldinga', bosim: 'Bosim qiling', ushla: 'Raqibingizni ushlang', boshtop: "To'pga birinchi yeting", qabul: 'Pas sizga kelyapti' };
  const HINT = { joy: "Keskin burilish qo'riqchini ortda qoldiradi", qarshi: 'E: "orqaga tashla!"', bosim: "F: to'pni tortib olish", ushla: 'Probel: avtomatik ushlash', boshtop: '', qabul: "Yashil doira: to'p shu yerga keladi" };
  const DRILL = [
    ['Sariq doiraga yuguring', "W A S D. Chiziq qizil: raqib pas yo'lini to'syapti"],
    ["Chiziq yashil: siz ochiqsiz", "To'p so'rash: sichqonchaning o'ng tugmasini bosing"],
    ['Pas sizga kelyapti', "Yashil doira: to'p shu yerga keladi"],
    ['Sherikka pas bering', "Sichqonchani unga qarating va o'ng tugmasini bosing"],
    ['Darvozaga zarba bering', "Darvozani nishonga oling, sichqonchaning chap tugmasini bosib turing va qo'yib yuboring"],
  ];
  let taskTxt = '', taskT = 0;
  function toast(text, v) {
    const li = document.createElement('li');
    li.textContent = v === undefined ? text : `${text} ${v > 0 ? '+' : ''}${fmt(v)}`;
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
    if (bigT > 0 && ((bigT -= dt) <= 0 || (bigGoal && m.phase !== 'goal'))) { bigT = 0; $('katta').hidden = true; }
    let k = m.b.owner === m.u ? 'top' : m.b.owner < 0 && m.b.passTo === m.u ? 'qabul' : m.zone.kind, a, b;
    if (m.mashq) { k = 'mashq' + m.mashq.step; [a, b] = DRILL[m.mashq.step]; $('mashq').textContent = `Mashq ${m.mashq.step + 1}/5. Enter: o'tkazib yuborish`; }
    else if (k === 'top') { a = "To'p sizda"; b = "Sichqoncha: chap tugma zarba, o'ng tugma pas"; }
    else {
      a = TASK[k] || ''; b = HINT[k] || '';
      if ((k === 'joy' || k === 'qarshi') && m.b.owner >= 0) {
        const o = m.P[m.b.owner];
        if (S.isOpen(m)) { a = "Ochiqsiz: to'p so'rang"; b = "Sichqonchaning o'ng tugmasini bosing"; k = 'ochiq'; }
        if (m.req && o.team === 0 && m.t - m.req.t < S.REQT[m.o.diff]) { a = "So'rovingiz eshitildi"; b = "Chiziq yashil bo'lishi bilan pas keladi"; k = 'soradi'; }
      }
    }
    taskT += dt;
    if (k !== taskTxt && (taskT > 0.35 || k === 'qabul' || k === 'top')) {
      taskTxt = k; taskT = 0;
      $('vazifa').textContent = a; $('vazifa').hidden = !a;
      if (b) { const s = document.createElement('small'); s.textContent = b; $('vazifa').append(s); }
    }
  }

  function events() {
    for (const e of m.ev) {
      if (mode === 'menyu') continue;
      if (e.k === 'kick') thump(e.v > 14 ? 130 : 190, e.v > 14 ? 0.5 : 0.22, 0.12);
      else if (e.k === 'touch') thump(230, 0.05, 0.05);
      else if (e.k === 'wall') { thump(90, Math.min(0.35, e.v * 0.025), 0.16); hiss(700, Math.min(0.12, e.v * 0.01), 0.12); }
      else if (e.k === 'tackle') hiss(420, 0.08, 0.14);
      else if (e.k === 'save') { hiss(500, 0.16, 0.3); if (e.team === 0) big('Seyv!', 0.8); }
      else if (e.k === 'sizga') { thump(620, 0.16, 0.12); if (m.o.diff === 0 && slowT <= 0) slowT = 0.5; }
      else if (e.k === 'raqibda') toast("To'p raqibda, avval qaytarib oling");
      else if (e.k === 'qadam') thump(880, 0.12, 0.16);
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

  function farBall() {
    const u = m.P[m.u], b = m.b, d = hyp(b.x - u.x, b.y - u.y);
    if (m.phase === 'goal') return true;
    return d > (ff ? 10 : 12) && b.owner !== m.u && b.passTo !== m.u && m.zone.kind !== 'bosim';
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
        if (m.b.kind === 'zarba' || hyp(m.b.vx, m.b.vy) > 13) trail.push([m.b.x, m.b.y, m.b.z]); else trail.shift();
        if (trail.length > 9) trail.shift();
      }
      if (n >= 14) acc = 0;
      al = clamp(acc / DT, 0, 1);
      if (mode === 'match') {
        if (m.phase === 'half') { events(); halftime(); }
        else if (m.phase === 'end') { events(); if (m.mashq) real(); else finish(); }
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
    let seen = drilled;
    try { seen = seen || !!localStorage.getItem('owf5x5m'); } catch (e) { /* xotira yo'q */ }
    if (seen) real(); else mashq();
  }
  function mashq() { begin(true); }
  function real() {
    drilled = true;
    try { localStorage.setItem('owf5x5m', '1'); } catch (e) { /* xotira yo'q */ }
    const after = m && m.mashq; begin(false);
    if (after) big('Endi haqiqiy match', 1.4);
  }
  function begin(drill) {
    audio();
    if (ac && ac.state === 'suspended') ac.resume();
    for (const k in keys) keys[k] = false;
    mouse.l = false; edge.pass = edge.through = edge.tackle = edge.scan = false; bigT = 0;
    m = S.createMatch({ mashq: drill, seed: (Math.random() * 1e9) | 0, role: opts.role, rel: +opts.rel, energy: +opts.energy, diff: +opts.diff, half: +opts.half });
    zoneV = { x: m.zone.x, y: m.zone.y }; trail = []; acc = 0; slowT = 0; ffTime = 0; realTime = 0; frames = 0; laneV = 1; answers = {}; taskTxt = ''; taskT = 1; $('vazifa').hidden = true; if (!drill) streak++;
    $('mashq').hidden = !drill; $('hisob').hidden = $('holat').hidden = drill;
    $('xabar').textContent = ''; $('izoh').value = ''; $('katta').hidden = true;
    mode = 'match'; show(null); whistle(1);
    if (!drill) toast('Topshiriq: ' + m.task.text);
    if (document.activeElement) document.activeElement.blur();
  }
  function pause() {
    mode = 'pauza'; $('davom').textContent = 'Davom etish'; $('tSarlavha').textContent = 'Tanaffusda'; $('tHisob').textContent = m.score.join(':');
    $('tMatn').textContent = m.mashq ? "Mashq to'xtatildi." : "Match to'xtatildi."; $('chiqish').textContent = m.mashq ? "Mashqni o'tkazib yuborish" : 'Matchni tugatish'; show('tanaffus'); $('davom').focus();
  }
  function go() { if (m.phase === 'half') { S.resume(m); whistle(1); } acc = 0; mode = 'match'; show(null); if (document.activeElement) document.activeElement.blur(); }
  function halftime() {
    mode = 'pauza'; whistle(2);
    const u = m.us, z = u.inZone / Math.max(1, u.off);
    $('tSarlavha').textContent = "Yarmi o'ynaldi, yana bitta bo'lim bor"; $('tHisob').textContent = m.score.join(':');
    $('tMatn').textContent = 'Murabbiy: ' + (m.task.ok ? "topshiriqni bajardingiz, zo'r. " : m.task.id === 'zona' ? `to'psiz vaqtning ${Math.round(z * 100)}% ini zonada o'tkazdingiz, maqsad 50%. ` : `topshiriq: ${m.task.done}/${m.task.need}. `) +
      (z < 0.3 ? "Joyingizni tez-tez tashlab ketyapsiz, zonaga qarang." : u.touches < 5 ? "Ko'proq bo'sh joyga chiqing va to'p so'rang." : u.losses > u.wins + 2 ? "To'pni ko'p yo'qotyapsiz, oldinroq pas bering." : 'Shu zaylda davom eting.');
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
    for (const r of u.log.sort((x, y) => Math.abs(y.v) - Math.abs(x.v))) row(lg, [r.text + (r.n > 1 ? ` (${r.n} marta)` : ''), (r.v > 0 ? '+' : '') + fmt(r.v, Math.abs(r.v * 10 % 1) > 0.01 && Math.abs(r.v * 10 % 1) < 0.99 ? 2 : 1)]);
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
      ['Atrofga qarash', `${u.scans} marta`],
      ['Tezlatilgan vaqt', `${ffTime.toFixed(0)} soniya`],
      ['Kadr tezligi', `${(frames / Math.max(0.1, realTime)).toFixed(0)} FPS`],
    ];
    for (const r of m.rep) row(st, r);
    asked = false; $('s1').parentNode.classList.remove('diqqat');
    $('nusxa').textContent = 'Natijalarni nusxalash'; $('nIzoh').textContent = 'Nusxalangan matnni menga yuborsangiz, keyingi sozlashni shunga qarab qilaman.';
    document.querySelectorAll('[data-q] input').forEach((i) => { i.checked = false; });
    save(); show('yakun'); $('yNatija').tabIndex = -1; $('yNatija').focus({ preventScroll: true });
  }
  function report() {
    const names = { ...(m.phase === 'end' ? {} : { sabab: "Nega to'xtatdi" }), qiziq: "To'psiz o'ynash qiziqligi (1-5)", top: "To'p yetarli keldimi", sherik: 'Sheriklar' };
    return [`OWFootball 5x5 sinov, ${streak}-match (${opts.role}, qiyinlik ${['oson', "o'rta", 'qiyin'][+opts.diff]}, munosabat ${opts.rel}, energiya ${opts.energy}, zona ${opts.zona === '0' ? 'yashirin' : "ko'rinadi"})`,
      `Hisob ${m.score.join(':')}, reyting ${fmt(m.us.rating)}, gol ${m.us.goals}, golli pas ${m.us.assists}`,
      ...m.rep.map((r) => `${r[0]}: ${r[1]}`), ...Object.keys(names).map((k) => `${names[k]}: ${answers[k] || '-'}`),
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

  const Q = { sabab: ['Zerikdim', 'Nima qilishni bilmadim', "To'p kelmadi", 'Boshqaruv qiyin', 'Sekin ishladi', 'Shunchaki sinadim'], qiziq: ['1', '2', '3', '4', '5'], top: ['Kam', 'Yetarli', "Ko'p"], sherik: ['Yomon', "O'rtacha", 'Yaxshi'] };
  document.querySelectorAll('[data-q]').forEach((box) => {
    const k = box.dataset.q;
    for (const v of Q[k]) {
      const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
      i.type = 'radio'; i.name = 'q_' + k; i.value = v; s.textContent = k === 'qiziq' ? { 1: '1 zerikarli', 5: '5 juda qiziq' }[v] || v : v; l.append(i, s); box.append(l);
      i.addEventListener('change', () => { answers[k] = v; save(true); if (answers.qiziq) copy(); });
    }
  });
  $('izoh').addEventListener('input', () => { save(true); $('nusxa').textContent = 'Natijalarni nusxalash'; $('nIzoh').textContent = "Izohni yozib bo'lgach, nusxalash tugmasini bosing."; });
  $('soz').addEventListener('submit', (e) => { e.preventDefault(); opts = Object.fromEntries(new FormData(e.target)); fullscreen(); start(); });
  $('davom').addEventListener('click', () => { fullscreen(); go(); });
  $('chiqish').addEventListener('click', () => (m.mashq ? real() : finish()));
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

  attract(); show('bosh');
  cam.x = -L - 13; cs = Math.cos(cam.pitch); sn = Math.sin(cam.pitch);
  requestAnimationFrame(frame);
  window.OWF = { get m() { return m; }, get mode() { return mode; }, get ff() { return ff; }, get slow() { return slowT; }, ground, proj, cam, tick, report };
})();
