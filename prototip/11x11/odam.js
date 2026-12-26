/* OWFootball 11x11 sinov: futbolchining 3D skeleti va harakatlari.
   Faqat ko'rinish: sim.js dagi holatni o'qiydi, o'yin qoidalariga ta'sir qilmaydi. */
(function () {
  'use strict';
  const { clamp, hyp, DT } = window.Sim, PI = Math.PI, TAU = PI * 2;
  // bo'g'imlar orasi, metrda (bo'yi 1,80 m odam uchun)
  const TH = 0.43, SH = 0.43, UA = 0.28, FA = 0.25, SPINE = 0.52;
  const SX = -0.5, SY = 0.28; // soya: quyosh qarshi darvoza ortida botyapti
  const mix = (a, b, k) => a + (b - a) * k;
  const ss = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const frac = (v) => v - Math.floor(v);
  const V = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const M = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const N = (a) => { const d = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };
  const shades = {};
  const dark = (c) => shades[c] || (shades[c] = '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * [0.74, 0.77, 0.86][(i - 1) / 2]).toString(16).padStart(2, '0')).join(''));

  // Ikki bo'g'inli oyoq-qo'l: uchi maqsadga yetadi, tizza yoki tirsak `hint` tomonga bukiladi
  function ik(a, b, l1, l2, hint) {
    let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d = Math.hypot(u[0], u[1], u[2]) || 1e-3;
    u = [u[0] / d, u[1] / d, u[2] / d];
    d = clamp(d, Math.abs(l1 - l2) + 0.06, (l1 + l2) * 0.995);
    const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const o = hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2], n = N([hint[0] - u[0] * o, hint[1] - u[1] * o, hint[2] - u[2] * o]);
    return [V(V(a, u, k), n, h), V(a, u, d)];
  }

  window.Odam = function (g, proj, C) {
    const HAIR = ['#1d1a1e', '#3b2a20', '#1d1a1e', '#6b4a2c', '#2a2024', '#17161a', '#a8814a'];
    const BOOT = ['#20222c', '#f2f2ee', '#ffc94d', '#20222c', '#58c4c0', '#e8573f'];

    function fresh(p, x, y) {
      return { x, y, th: Math.atan2(p.fy, p.fx), ph: (p.i * 0.37) % 1, vx: 0, vy: 0, ax: 0, ay: 0, hd: 0, act: null, D: 0, d0: -9, side: 1, z: 0, vz: 0, jt: -9, cel: 0, sad: 0, up: 0, gd: 0, sh: 0, st: 0, hold: 0, reach: 0, over: 0, lf: 0, low: 0, dt: 0, h: 0.95 + ((p.i * 37) % 10) / 100, pose: null };
    }
    const ez = (v, k, to, up, dn, dt) => { v[k] += (to - v[k]) * (1 - Math.exp(-dt * (to > v[k] ? up : dn))); };

    /* ---------- Hodisalar ---------- */

    function event(m, e) {
      const w = m.vw, b = m.b, t0 = m.t - DT; if (!w) return; // t0: chizilayotgan kadr vaqti hodisadan orqada
      const at = (i) => m.P[i].vw;
      if (e.k === 'kick' && e.i >= 0 && at(e.i)) {
        const p = m.P[e.i], v = at(e.i), a = Math.atan2(b.vy, b.vx), pw = clamp((e.v - 9) / 13, 0, 1), from = w.ball || [e.x, e.y, 0];
        if (w.aut && w.aut.by === e.i && m.t - w.aut.t < 1.2) { v.act = { k: 'tashla', t: t0, a }; w.kb = { t: t0, D: 0.12, p: from }; return; }
        if (e.z > 1.2) { v.act = { k: 'bosh', t: t0, a }; if (v.z < 0.05) v.vz = 2; return; }
        const r = -(from[0] - v.x) * Math.sin(a) + (from[1] - v.y) * Math.cos(a), D = 0.06 + 0.04 * pw;
        v.act = { k: 'tep', t: t0, a, pw, q: r < -0.06 ? -1 : 1, D, p: from };
        w.kb = { t: t0, D, p: from };
        if (p.role === 'dv' && from[2] > 0.6) v.hold = 0;
      } else if (e.k === 'touch' && at(e.i)) {
        const v = at(e.i);
        if (!v.act || m.t - v.act.t > 0.3) v.act = { k: 'tur', t: t0, q: frac(v.ph) > 0.5 ? 1 : -1 };
      } else if (e.k === 'tackle' && e.i >= 0 && at(e.i)) {
        const v = at(e.i), r = -(b.x - v.x) * Math.sin(v.th) + (b.y - v.y) * Math.cos(v.th);
        v.act = { k: 'ol', t: t0, q: r < 0 ? -1 : 1, a: Math.atan2(b.y - v.y, b.x - v.x), p: [b.x, b.y, 0.1] };
      }
    }

    /* ---------- Holat ---------- */

    function update(m, pos, al) {
      const w = m.vw || (m.vw = { now: m.t, own: -1, kb: null, ball: null, aut: null, R: [1, 0, 0, 0, 1, 0, 0, 0, 1] }), b = m.b;
      const now = Math.max(w.now, m.t - DT + al * DT), dt = Math.min(0.1, now - w.now); w.now = now;
      if (m.set && m.set.kind === 'aut') w.aut = { by: m.set.by, t: m.t };
      if (b.owner !== w.own) {
        const v = b.owner >= 0 && m.P[b.owner].vw;
        if (v && !m.set && !(v.act && now - v.act.t < 0.25)) v.act = { k: 'qabul', t: now, q: -(b.x - v.x) * Math.sin(v.th) + (b.y - v.y) * Math.cos(v.th) < 0 ? -1 : 1 };
        w.own = b.owner;
      }
      m.P.forEach((p, i) => {
        const x = pos[i][0], y = pos[i][1], v = p.vw || (p.vw = fresh(p, x, y)), gk = p.ln === 'dv';
        let ds = hyp(x - v.x, y - v.y);
        if (ds > 1.5) { ds = 0; v.vx = v.vy = v.ax = v.ay = 0; v.th = Math.atan2(p.fy, p.fx); }
        v.x = x; v.y = y; v.dt = dt;
        if (dt > 0) {
          const k = 1 - Math.exp(-dt * 16), ox = v.vx, oy = v.vy, ka = 1 - Math.exp(-dt * 9);
          v.vx += (p.vx - v.vx) * k; v.vy += (p.vy - v.vy) * k;
          v.ax += ((v.vx - ox) / dt - v.ax) * ka; v.ay += ((v.vy - oy) / dt - v.ay) * ka;
        }
        const sp = v.sp = hyp(v.vx, v.vy), bx = b.x - x, by = b.y - y, bd = hyp(bx, by) || 1, mine = b.owner === i;
        const act = v.act, ta = act ? now - act.t : 9;
        if (act && ta > 0.75) v.act = null;
        // qayoqqa qarab turadi: yugurganda yo'nalishiga, himoyada sekin yurganda to'pga
        let tx = v.vx / (sp || 1), ty = v.vy / (sp || 1), rate = 11;
        const face = gk ? (bd < 45 ? clamp((6 - sp) / 1.5, 0, 1) : 0.5) : p.team !== m.ctrl && !mine && bd < 18 ? clamp((4.5 - sp) / 1.4, 0, 0.92) : 0;
        const kf = sp < 0.7 ? 1 : face;
        tx = tx * (1 - kf) + (bx / bd) * kf; ty = ty * (1 - kf) + (by / bd) * kf;
        let to = Math.atan2(ty, tx);
        if (mine && sp < 0.7) to = Math.atan2(p.fy, p.fx);
        if (act && act.a !== undefined && ta < 0.32) { to = act.a; rate = 20; }
        if (m.phase !== 'goal' || ta < 0.4) v.th += clamp(wrap(to - v.th) * (1 - Math.exp(-dt * rate)), -13 * dt, 13 * dt);
        // qadam bosib o'tilgan masofaga bog'langan, shuning uchun oyoq yerda sirpanmaydi
        const fw = sp > 0.3 ? (v.vx * Math.cos(v.th) + v.vy * Math.sin(v.th)) / sp : 1;
        v.fw = fw; v.L = (0.8 + 0.5 * Math.max(0, sp - 1)) * (0.62 + 0.38 * Math.max(0, fw)); v.ph += ds / v.L;
        // bosh to'pga buriladi, Q bosilganda ikki tomonga qaraydi
        const scan = i === m.u && now - m.scanT < 0.75;
        const goal = m.phase === 'goal', won = goal && p.team !== m.koTeam;
        ez(v, 'hd', scan ? Math.sin((now - m.scanT) * TAU / 0.75) * 1.5 : goal && !won ? 0.45 * Math.sin(now * 2.6 + i) : clamp(wrap(Math.atan2(by, bx) - v.th), -1.25, 1.25), scan ? 30 : 7, scan ? 30 : 7, dt);
        // sakrash: havodagi to'p tushib kelayotganda yaqin turganlar
        if (v.z <= 0 && b.owner < 0 && b.vz < 0 && b.z > 1.55 && b.z < 2.7 && bd < 1.7 && now - v.jt > 1.2 && !gk) { v.vz = 2.7; v.jt = now; }
        ez(v, 'cel', won && m.phaseT < 2.3 - (i % 5) * 0.09 ? 1 : 0, 9, 5, dt); ez(v, 'sad', goal && !won ? 1 : 0, 3, 4, dt);
        if (v.cel > 0.6 && v.z <= 0 && frac(now * 0.9 + i * 0.23) < 0.3) v.vz = 1.9 + (i % 4) * 0.25;
        if (v.vz || v.z > 0) { v.z += v.vz * dt; v.vz -= 9.8 * dt; if (v.z <= 0) { v.z = 0; v.vz = 0; } }
        // darvozabon
        const dive = gk && ((p.dive && m.phase === 'play') || now - p.diveT < 0.5);
        if (dive && v.D < 0.05) { v.d0 = now; v.side = p.dy < 0 || (p.dy === 0 && p.vy < 0) ? -1 : 1; }
        ez(v, 'D', dive ? 1 : 0, 11, 4.5, dt);
        const loose = b.owner < 0 && b.kicker !== i;
        ez(v, 'reach', gk && loose && bd < 2.6 && !m.set ? 1 : 0, 16, 6, dt);
        const set = m.set, thr = set && set.kind === 'aut' && set.by === i && hyp(x - set.x, y - set.y) < 1.3 && (mine || m.phaseT < SET0);
        ez(v, 'over', thr ? 1 : 0, 9, 12, dt); ez(v, 'hold', (mine && b.held) || thr ? 1 : 0, 9, 12, dt);
        // tana holatlari
        const o = b.owner >= 0 ? m.P[b.owner] : null, near = o && o.team !== p.team ? bd : 99;
        ez(v, 'gd', gk ? (bd < 32 && !b.held && m.ctrl !== p.team ? 0.9 : 0) : near < 5 && sp < 4.6 ? 1 : 0, 6, 4, dt);
        ez(v, 'sh', p.shield ? 1 : 0, 8, 6, dt); ez(v, 'st', p.stun > 0 && !(act && act.k === 'ol' && ta < 0.3) ? 1 : 0, 14, 5, dt);
        ez(v, 'up', p.team === 0 && i === m.u && ((m.req && now - m.req.t < 1) || (p.say && now - p.sayT < 0.8)) ? 1 : 0, 10, 5, dt);
        v.ch = i === m.u && mine && m.charge > 0 ? m.charge : 0;
        v.pose = pose(m, p, v, now, gk);
      });
      return w;
    }
    const SET0 = 0.9;

    /* ---------- Poza: barcha bo'g'imlarning maydondagi o'rni ---------- */

    function pose(m, p, v, now, gk) {
      const { x, y, h, sp } = v, c = Math.cos(v.th), s = Math.sin(v.th), F = [c, s, 0], R = [-s, c, 0], Z = [0, 0, 1];
      const run = clamp((sp - 1) / 5.8, 0, 1), amp = clamp(sp / 1.4, 0, 1), act = v.act, ta = act ? now - act.t : 9, i = p.i;
      const vis = m.vw.ball || [m.b.x, m.b.y, m.b.z], idle = (1 - amp) * Math.sin(now * (1.5 + (i % 4) * 0.2) + i * 1.3);
      let low = 0.34 * v.gd + 0.42 * v.sh + 0.3 * v.st + 0.25 * v.ch + (gk ? 0.15 * v.gd : 0);
      // og'ish: tezlanish, tormoz va burilishda tana markazga qarab yotadi
      const la = 0.021, lx0 = clamp(v.ax * la, -0.4, 0.4), ly0 = clamp(v.ay * la, -0.4, 0.4);
      let lf = 0.04 + 0.17 * run * v.fw + 0.16 * v.gd + 0.1 * v.sh + (0.34 + 0.12 * Math.sin(now * 17 + i)) * v.st + 0.1 * v.sad, ls = (0.03 + 0.03 * v.sad) * idle;

      // harakat (tepish, tortib olish, ...) og'irligi
      let ax = null, aw = 0, aq = 1, arm = 0, armP = 0;
      if (act) {
        if (act.k === 'tep') {
          const D = act.D, dir = [Math.cos(act.a), Math.sin(act.a), 0], u = ta / D, hipZ = 0.85 * h;
          const back = [x - dir[0] * (0.18 + 0.34 * act.pw), y - dir[1] * (0.18 + 0.34 * act.pw), 0.2 + 0.36 * act.pw], hit = [act.p[0] - dir[0] * 0.13, act.p[1] - dir[1] * 0.13, clamp(act.p[2] + 0.1, 0.1, 0.6)];
          const fol = [x + dir[0] * (0.52 + 0.2 * act.pw) + dir[1] * act.q * 0.14, y + dir[1] * (0.52 + 0.2 * act.pw) - dir[0] * act.q * 0.14, 0.3 + (hipZ - 0.3) * act.pw];
          ax = u < 0.4 ? back : u < 1 ? M(back, hit, Math.pow((u - 0.4) / 0.6, 1.4)) : M(hit, fol, 1 - Math.pow(1 - clamp((ta - D) / 0.15, 0, 1), 2));
          aw = ss(ta / (0.5 * D)) * (1 - ss((ta - D - 0.17) / (0.2 + 0.1 * act.pw))); aq = act.q;
          arm = aw * (0.45 + 0.55 * act.pw); low += 0.22 * aw; lf += aw * mix(-0.1 - 0.2 * act.pw, 0.12 * act.pw, ss((u - 1) / 1.6));
        } else if (act.k === 'ol') {
          aw = ta < 0.09 ? ta / 0.09 : 1 - ss((ta - 0.24) / 0.3); aq = act.q; ax = act.p.slice();
          low += 0.85 * aw; lf += 0.12 * aw; armP = 0.8 * aw;
        } else if (act.k === 'qabul') {
          aw = 0.9 * Math.sin(PI * clamp(ta / 0.3, 0, 1)); aq = act.q; ax = [vis[0], vis[1], clamp(vis[2] + 0.1, 0.1, 0.5)];
          low += 0.3 * aw; armP = 0.5 * aw;
        } else if (act.k === 'tur') {
          aw = 0.7 * Math.sin(PI * clamp(ta / 0.2, 0, 1)); aq = act.q; ax = [vis[0] - c * 0.12, vis[1] - s * 0.12, 0.1];
        } else if (act.k === 'bosh') {
          lf += (-0.2 + 0.7 * ss(ta / 0.12)) * (1 - ss((ta - 0.14) / 0.3)); armP = 0.8 * (1 - ss((ta - 0.2) / 0.25));
        } else if (act.k === 'tashla') lf += (-0.15 + 0.5 * ss(ta / 0.16)) * (1 - ss((ta - 0.2) / 0.3));
        if (aw < 0.001) ax = null;
      }
      if (v.z > 0.02 && v.cel < 0.3) armP = Math.max(armP, 0.6);
      if (v.over > 0) lf -= 0.12 * v.over;
      if (ax) { const dx = ax[0] - x, dy = ax[1] - y, d = hyp(dx, dy); if (d > 0.85) { ax[0] = x + (dx / d) * 0.85; ax[1] = y + (dy / d) * 0.85; } }
      const kl = 1 - Math.exp(-v.dt * 22); lf = v.lf += (lf - v.lf) * kl; low = v.low += (low - v.low) * kl;

      let U = N([lx0 + F[0] * lf + R[0] * ls, ly0 + F[1] * lf + R[1] * ls, 1]);
      const bob = amp * (0.016 + 0.026 * run) * -Math.cos(2 * TAU * (v.ph - 0.12)) * (run * 1.5 - 0.35);
      const hz = (0.885 - 0.035 * run - 0.2 * Math.min(1.2, low)) * h + bob + v.z + 0.006 * idle;
      let P = [x + R[0] * 0.035 * idle, y + R[1] * 0.035 * idle, hz]; // turganda og'irligini oyoqdan oyoqqa o'tkazadi
      const D = ss(v.D), hold = v.hold;
      if (D > 0.001) {
        const a = D * 1.42, tD = now - v.d0, up = 0.5 * Math.sin(PI * clamp(tD / 0.55, 0, 1)), S = [0, v.side, 0];
        U = N([U[0] * (1 - D), U[1] * (1 - D) + S[1] * Math.sin(a), Math.max(0.05, Math.cos(a)) + 0.16 * up]);
        P = [x, y, mix(hz, 0.2 + up, D)];
      }
      const Q = V(P, U, SPINE * h);

      // oyoqlar
      const uL = sp > 0.15 ? [v.vx / sp, v.vy / sp, 0] : F, side = 0.62 + 0.38 * Math.abs(v.fw);
      const a = (0.12 + 0.3 * clamp(sp / 2.4, 0, 1)) * side, d = clamp((2 * a) / v.L, 0.16, 0.64), legs = [];
      for (const q of [-1, 1]) {
        const f = frac(v.ph + (q > 0 ? 0.5 : 0)), sw = Math.cos(TAU * f);
        let xr, z, pt;
        if (f < d) { const k = f / d, he = Math.max(0, (k - 0.55) / 0.45); xr = a * (1 - 2 * k); z = 0.075 + 0.1 * he * he; pt = k < 0.2 ? 0.35 * (1 - k / 0.2) : -0.75 * he; }
        else {
          const k = (f - d) / (1 - d), H = 0.07 + 0.37 * run * v.fw * v.fw + 0.05 * run;
          xr = mix(-a, a, ss(k)) - (k < 0.5 ? run * 0.24 * Math.sin(TAU * k) : run * 0.15 * Math.sin(TAU * k));
          z = 0.075 + 0.1 * (1 - k) + H * Math.sin(PI * Math.pow(k, 0.66)); pt = mix(-0.75 - 0.5 * run, 0.35, Math.pow(k, 0.8));
        }
        const wide = 0.085 + 0.1 * (v.gd * (gk ? 1.3 : 0.8) + v.sh) + 0.03 * (1 - run), tw = [x - lx0 * 0.5, y - ly0 * 0.5, 0];
        let T = [tw[0] + R[0] * q * wide + uL[0] * xr * amp, tw[1] + R[1] * q * wide + uL[1] * xr * amp, mix(0.075, z, amp) + v.z * (0.9 + 0.35 * (q > 0 ? 1 : 0.5))];
        if (amp < 1) { const k = (1 - amp) * q * (0.06 + 0.1 * v.gd); T[0] += F[0] * k; T[1] += F[1] * k; }
        pt *= amp; if (v.z > 0.03) pt = -0.7;
        if (ax && q === aq) { T = M(T, ax, aw); pt = mix(pt, act.k === 'tep' ? (ta < act.D ? -0.7 : -0.35 * act.pw) : 0.1, aw); }
        else if (ax && act.k !== 'tur') { T = M(T, [x + R[0] * q * 0.1, y + R[1] * q * 0.1, 0.075], 0.75 * aw); pt *= 1 - aw; }
        if (D > 0.001) { const e = V(V(P, U, -0.8 * h), [F[0], F[1], 0.5], q * 0.13); e[2] = Math.max(0.08, e[2]); T = M(T, e, D); pt = mix(pt, -0.9, D); }
        const hip = V(V(V(P, R, q * 0.09 * h), F, 0.04 * sw * run), U, -0.02);
        // tizza doim oyoqning old tomoniga bukiladi: oyoq yo'nalishi bilan birga aylanadi, shuning uchun ag'darilib ketmaydi
        const e = N([T[0] - hip[0], T[1] - hip[1], T[2] - hip[2]]);
        const kneeOut = [-e[2] * R[1] + F[0] * 0.15 + R[0] * q * 0.1, e[2] * R[0] + F[1] * 0.15 + R[1] * q * 0.1, e[0] * R[1] - e[1] * R[0]], [kn, an] = ik(hip, T, TH * h, SH * h, kneeOut);
        const toe = [an[0] + F[0] * 0.17 * Math.cos(pt) + R[0] * q * 0.025, an[1] + F[1] * 0.17 * Math.cos(pt) + R[1] * q * 0.025, an[2] - 0.035 + 0.17 * Math.sin(pt)];
        legs.push({ q, hip, kn, an, toe: [toe[0], toe[1], Math.max(0.03, toe[2])], heel: [an[0] - F[0] * 0.035, an[1] - F[1] * 0.035, an[2] - 0.03], sw });
      }

      // qo'llar: qarama-qarshi oyoq bilan birga siltanadi, tirsak yugurganda bukiladi
      const arms = [], swing = (0.25 + 0.62 * run) * amp;
      let hands = null;
      const tired = v.sad;
      for (const q of [-1, 1]) {
        const sw = legs[q < 0 ? 0 : 1].sw;
        let A = -sw * swing + 0.06 + 0.05 * idle, fl = mix(0.28, 1.6, run) + 0.18 * -sw * run, out = 0.13 + 0.08 * run, inn = 0.3 * run;
        const put = (k, a1, f1, o1, i1) => { A = mix(A, a1, k); fl = mix(fl, f1, k); out = mix(out, o1, k); inn = mix(inn, i1, k); };
        if (v.gd > 0.01) put(v.gd * 0.7, gk ? 0.55 : 0.25, gk ? 1 : 0.75, gk ? 0.6 : 0.62, 0.1);
        if (v.sh > 0.01) put(v.sh * 0.85, q > 0 ? -0.5 : 0.1, 0.9, 0.95, 0.1);
        if (v.ch > 0) put(v.ch * 0.6, q === 1 ? -0.7 : 0.5, 0.6, 0.7, 0);
        if (v.st > 0.01) put(v.st * 0.8, 0.75 + 0.35 * Math.sin(now * 15 + q), 0.5, 0.6, 0);
        if (armP > 0.01) put(armP, -0.15, 1, 1.05, 0.1);
        if (arm > 0.01) put(arm, q === aq ? -0.85 : 0.95, 0.45, 0.62, 0);
        if (tired > 0.01) put(tired * 0.95, -0.42, 1.75, 0.78, 1.25);
        if (v.cel > 0.01) put(v.cel, 2.65 + 0.2 * Math.sin(now * 9 + i + q), 0.35, 0.3, 0);
        if (v.up > 0.01 && q === 1) put(v.up, 2.8 + 0.12 * Math.sin(now * 14), 0.15, 0.12, 0);
        const sho = V(V(V(Q, R, q * 0.185 * h), F, -0.06 * sw * amp), U, -0.03);
        const dirOf = (an, o, side1) => N([0, 1, 2].map((k) => -U[k] * Math.cos(an) * Math.cos(o) + F[k] * Math.sin(an) * Math.cos(o) + R[k] * q * Math.sin(o) * side1));
        let el = V(sho, dirOf(A, out, 1), UA * h);
        const fd = dirOf(A + fl, out * 0.6, 1), fd2 = N([0, 1, 2].map((k) => fd[k] - R[k] * q * inn * 0.6));
        let ha = V(el, fd2, FA * h);
        const grab = (T, k, hi) => { const r = ik(sho, T, UA * h, FA * h, hi); el = M(el, r[0], k); ha = M(ha, r[1], k); };
        if (hold > 0.01) {
          const T = M([x + F[0] * 0.3 + R[0] * q * 0.13, y + F[1] * 0.3 + R[1] * q * 0.13, P[2] + 0.28], [Q[0] - F[0] * 0.06 + R[0] * q * 0.1, Q[1] - F[1] * 0.06 + R[1] * q * 0.1, Q[2] + 0.58], v.over);
          grab(T, hold, [R[0] * q - F[0] * 0.3, R[1] * q - F[1] * 0.3, v.over > 0.5 ? 0.2 : -0.8]);
        }
        if (act && act.k === 'tashla' && ta < 0.5) { const k = clamp(ta / 0.14, 0, 1); grab([Q[0] + F[0] * mix(-0.1, 0.45, k) + R[0] * q * 0.1, Q[1] + F[1] * mix(-0.1, 0.45, k) + R[1] * q * 0.1, Q[2] + mix(0.5, 0.2, k)], 1 - ss((ta - 0.25) / 0.25), [R[0] * q, R[1] * q, 0.2]); }
        if (v.reach > 0.01 && v.D < 0.3) grab([vis[0] + R[0] * q * 0.1, vis[1] + R[1] * q * 0.1, Math.max(0.12, vis[2])], v.reach * 0.9, [R[0] * q, R[1] * q, -0.6]);
        if (D > 0.01) grab(V(V(Q, U, 0.6), F, 0.06 * q + 0.05), D, [F[0], F[1], 0.4]);
        arms.push({ q, sho, el, ha });
        hands = hands ? M(hands, ha, 0.5) : ha;
      }
      const ht = v.th + v.hd * (1 - D), look = [Math.cos(ht), Math.sin(ht)];
      const nod = 0.02 + 0.07 * v.sad, H = V(V(Q, U, (0.235 - 0.03 * v.sad) * h), [look[0], look[1], 0], nod);
      return { F, R, U, P, Q, H, look, legs, arms, hands };
    }

    /* ---------- To'p: oyoq yoki qo'ldan chiqadi ---------- */

    function ball(m, x, y, z, dt) {
      const w = m.vw, b = m.b, now = w.now;
      let q = [x, y, z];
      // to'p oyoq yetib kelguncha kutadi, keyin o'z yo'lini ozgina kechikib bosib o'tadi va sekin yetib oladi
      const hs = w.hist || (w.hist = []); hs.push([now, x, y, z]); while (hs.length > 2 && hs[1][0] < now - 0.3) hs.shift();
      const past = (t) => { let k = hs.length - 1; while (k > 0 && hs[k - 1][0] > t) k--; if (!k) return hs[0].slice(1); const a = hs[k - 1], c = hs[k]; return M(a.slice(1), c.slice(1), clamp((t - a[0]) / Math.max(1e-6, c[0] - a[0]), 0, 1)); };
      if (w.kb) {
        const kb = w.kb, u = now - kb.t;
        if (u > kb.D + 0.4 || m.phase === 'goal' && u > 0.6) w.kb = null;
        else {
          q = past(now - (u < kb.D ? u : kb.D * (1 - (u - kb.D) / 0.4)));
          if (!kb.o) kb.o = [kb.p[0] - q[0], kb.p[1] - q[1], kb.p[2] - q[2]];
          q = V(q, kb.o, 1 - ss((u - kb.D) / 0.25));
        }
      }
      for (const p of m.P) { const v = p.vw; if (v.hold > 0.02 && v.pose && !w.kb) q = M(q, V(v.pose.hands, [0, 0, 1], v.over > 0.5 ? 0.06 : 0), ss(v.hold)); }
      // yumalash: aylanish bosib o'tilgan yo'lga teng
      const o = w.ball;
      if (o) {
        const dx = q[0] - o[0], dy = q[1] - o[1], d = hyp(dx, dy);
        if (d > 1e-4 && d < 2) {
          const an = Math.min(1.1, d / 0.16), kx = -dy / d, ky = dx / d, c = Math.cos(an), s = Math.sin(an), t = 1 - c, A = [t * kx * kx + c, t * kx * ky, s * ky, t * kx * ky, t * ky * ky + c, -s * kx, -s * ky, s * kx, c], B = w.R, n = [];
          for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) n.push(A[r * 3] * B[k] + A[r * 3 + 1] * B[3 + k] + A[r * 3 + 2] * B[6 + k]);
          w.R = n;
        }
      }
      w.ball = q;
      return q;
    }
    const G = (1 + Math.sqrt(5)) / 2, ICO = [];
    for (const a of [-1, 1]) for (const c of [-G, G]) ICO.push(N([0, a, c]), N([a, c, 0]), N([c, 0, a]));
    function ballSkin(m, X, Y, r) {
      const Rm = m.vw.R;
      g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill();
      g.save(); g.clip(); g.fillStyle = '#23283a';
      for (const v of ICO) {
        const vx = Rm[0] * v[0] + Rm[1] * v[1] + Rm[2] * v[2], vy = Rm[3] * v[0] + Rm[4] * v[1] + Rm[5] * v[2], vz = Rm[6] * v[0] + Rm[7] * v[1] + Rm[8] * v[2];
        if (vx > 0.1) continue; // kameradan narigi tomonda
        g.beginPath(); g.ellipse(X + vy * r * 0.96, Y - vz * r * 0.96, r * 0.32, r * 0.32 * Math.max(0.25, -vx), Math.atan2(-vz, vy) + PI / 2, 0, 7); g.fill();
      }
      g.fillStyle = 'rgba(20,26,50,.2)'; g.beginPath(); g.arc(X, Y, r, 0.1, PI - 0.1); g.arc(X, Y - r * 0.45, r * 1.05, PI - 0.35, 0.35, true); g.fill();
      g.restore();
    }

    /* ---------- Chizish ---------- */

    const pj = (a) => proj(a[0], a[1], a[2]);
    const sm = (a, b, k) => ({ X: mix(a.X, b.X, k), Y: mix(a.Y, b.Y, k), s: mix(a.s, b.s, k) });
    function limb(a, b, ra, rb, col) {
      const dx = b.X - a.X, dy = b.Y - a.Y, wa = ra * a.s, wb = rb * b.s;
      g.fillStyle = col; g.beginPath();
      if (dx * dx + dy * dy <= (wa - wb) * (wa - wb) + 0.05) g.arc(wa > wb ? a.X : b.X, wa > wb ? a.Y : b.Y, Math.max(wa, wb), 0, 7);
      else { const n = Math.atan2(dy, dx); g.arc(a.X, a.Y, wa, n + PI / 2, n + PI * 1.5); g.arc(b.X, b.Y, wb, n - PI / 2, n + PI / 2); g.closePath(); }
      g.fill();
    }
    function shadow(p) {
      const o = p.vw.pose, a0 = proj(p.vw.x, p.vw.y, 0);
      if (!a0 || a0.d < 1.6 || a0.s < 9) return;
      const at = (q) => proj(q[0] + q[2] * SX, q[1] + q[2] * SY, 0.015), line = (...qs) => { let st = 0; for (const q of qs) { const c = at(q); if (!c) return; if (st) g.lineTo(c.X, c.Y); else g.moveTo(c.X, c.Y); st = 1; } };
      g.beginPath();
      for (const l of o.legs) line(l.hip, l.kn, l.an, l.toe);
      for (const r of o.arms) line(r.sho, r.el, r.ha);
      line(o.arms[0].sho, o.legs[0].hip); line(o.arms[1].sho, o.legs[1].hip); line(o.Q, o.P); line(o.arms[0].sho, o.arms[1].sho);
      line(V(o.H, o.R, -0.05), V(o.H, o.R, 0.05)); line(V(o.H, o.U, -0.12), V(o.H, o.U, 0.05));
      g.strokeStyle = 'rgba(8,14,30,.34)'; g.lineWidth = a0.s * 0.12; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
    }

    function draw(m, p) {
      const v = p.vw, o = v.pose, base = proj(v.x, v.y, 0.9), gk = p.ln === 'dv', i = p.i;
      if (!base || base.d < 1.6) return;
      const S = base.s, big = S > 42;
      const shirt = gk ? (p.team ? '#7a5bb5' : '#e6a52c') : p.team ? C.oq : C.anor, trim = gk ? '#ffffff' : p.team ? C.kok : '#f3ead9';
      const shorts = gk ? dark(shirt) : p.team ? C.kok : '#f3ead9', sock = gk ? shirt : p.team ? C.oq : C.anor, skin = C.teri[(i * 7) % 5], boot = BOOT[(i * 5 + (i > 10 ? 2 : 0)) % 6];
      const sh = [pj(o.arms[0].sho), pj(o.arms[1].sho)], hp = [pj(o.legs[0].hip), pj(o.legs[1].hip)], P = pj(o.P), Q = pj(o.Q), H = pj(o.H);
      if (!sh[0] || !sh[1] || !hp[0] || !hp[1] || !P || !Q || !H) return;
      const far = Math.abs(o.R[0]) > 0.3 ? Math.sign(o.R[0]) : 0, parts = []; // far: kameradan narigi tomondagi qo'l-oyoq
      o.legs.forEach((l, k) => parts.push([(l.hip[0] + l.kn[0] + l.an[0]) / 3 + (far === l.q ? 0.3 : 0), () => {
        const c = far === l.q ? dark : (z) => z, kn = pj(l.kn), an = pj(l.an), toe = pj(l.toe), he = pj(l.heel); if (!kn || !an || !toe || !he) return;
        limb(he, toe, 0.05, 0.04, c(boot));
        limb(kn, an, 0.058, 0.04, c(skin)); limb(sm(kn, an, 0.2), an, 0.062, 0.043, c(sock));
        if (big) limb(sm(kn, an, 0.17), sm(kn, an, 0.25), 0.062, 0.062, c(p.team && !gk ? C.kok : '#f3ead9'));
        limb(hp[k], kn, 0.09, 0.06, c(skin)); limb(hp[k], sm(hp[k], kn, 0.56), 0.105, 0.098, c(shorts));
      }]));
      o.arms.forEach((r, k) => parts.push([(r.sho[0] + r.el[0] + r.ha[0]) / 3 + (far === r.q ? 0.3 : far ? -0.3 : 0), () => {
        const c = far === r.q ? dark : (z) => z, el = pj(r.el), ha = pj(r.ha); if (!el || !ha) return;
        limb(sh[k], el, 0.052, 0.043, c(gk ? shirt : skin)); limb(el, ha, 0.043, 0.032, c(gk ? shirt : skin));
        limb(ha, ha, gk ? 0.062 : 0.043, gk ? 0.062 : 0.043, c(gk ? '#f4f4f0' : skin));
        if (big && !gk) limb(sh[k], sm(sh[k], el, 0.68), 0.06, 0.063, c(trim));
        limb(sh[k], sm(sh[k], el, 0.58), 0.072, 0.066, c(shirt));
      }]));
      parts.push([o.P[0] * 0.5 + o.Q[0] * 0.5, () => {
        limb(hp[0], hp[1], 0.105, 0.105, shorts);
        const w0 = sm(hp[0], P, 0.25), w1 = sm(hp[1], P, 0.25), lift = 0.09, u0 = sm(w0, sh[0], lift), u1 = sm(w1, sh[1], lift);
        g.fillStyle = shirt; g.beginPath(); g.moveTo(sh[0].X, sh[0].Y); g.lineTo(sh[1].X, sh[1].Y); g.lineTo(u1.X, u1.Y); g.lineTo(u0.X, u0.Y); g.closePath(); g.fill();
        limb(sm(Q, P, 0.12), sm(P, Q, 0.1), 0.135, 0.12, shirt); limb(sh[0], sh[1], 0.07, 0.07, shirt); limb(sh[0], u0, 0.07, 0.085, shirt); limb(sh[1], u1, 0.07, 0.085, shirt);
        // soya tomoni: tanaga hajm beradi
        const l = sh[0].X + hp[0].X < sh[1].X + hp[1].X ? 0 : 1, uu = l ? u1 : u0;
        limb(sm(sh[l], uu, 0.12), uu, 0.05, 0.07, p.team && !gk ? 'rgba(40,56,100,.2)' : 'rgba(40,6,24,.22)');
        const back = o.F[0], an = Math.atan2(Q.Y - P.Y, Q.X - P.X) + PI / 2;
        if (Math.abs(back) > 0.3 && S > 17 && !gk) {
          const c = sm(Q, P, back > 0 ? 0.4 : 0.22); g.save(); g.translate(c.X, c.Y); g.rotate(an); g.scale(S * 0.03 * Math.abs(back), S * 0.03);
          if (back > 0) { g.fillStyle = p.team ? C.kok : '#fff'; g.font = '700 10px Bahnschrift, sans-serif'; g.textAlign = 'center'; g.fillText(String(p.num), 0, 3.6); }
          else if (big) { g.fillStyle = trim; g.fillRect(-5.2, 0.4, 10.4, 1.5); g.beginPath(); g.arc(2.9, -2, 1, 0, 7); g.fill(); }
          g.restore();
        }
      }]);
      parts.push([o.H[0] + (o.U[2] > 0.6 ? -0.4 : 0), () => head(i, o, Q, H, skin, big, trim)]);
      parts.sort((a, b) => b[0] - a[0]);
      for (const q of parts) q[1]();
    }

    function head(i, o, Q, H, skin, big, trim) {
      const s = H.s, hx = o.look[0], hy = o.look[1], hair = HAIR[(i * 3) % 7], style = (i * 5) % 7;
      if (big) limb(Q, sm(Q, H, 0.14), 0.07, 0.066, trim); limb(sm(Q, H, 0.2), H, 0.056, 0.055, dark(skin));
      g.save(); g.translate(H.X, H.Y); g.rotate(Math.atan2(H.Y - Q.Y, H.X - Q.X) + PI / 2); g.scale(s, s);
      const E = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
      E(0, 0.005, 0.105, 0.13, skin);
      if (style !== 6) { // 6: sochi olingan
        const r = style === 1 ? 0.03 : style === 4 ? 0.012 : 0.004;
        g.fillStyle = hair; g.beginPath(); g.ellipse(-hy * 0.012, -0.022, 0.112 + r, 0.12 + r, 0, 0, 7); g.fill();
        if (style === 1) for (let k = 0; k < 7; k++) E(Math.cos(PI + (k * PI) / 6) * 0.115, -0.045 + Math.sin(PI + (k * PI) / 6) * 0.1, 0.036, 0.036, hair);
        if (style === 3 && hx > -0.3) E(-hy * 0.05, 0.05, 0.095, 0.1, hair);
      } else if (hx > -0.2) E(-hy * 0.015, -0.02, 0.105, 0.112, dark(skin));
      // yuz: kameraga qaraganda to'liq, yonboshda yarim, orqadan ko'rinmaydi
      const f = clamp(0.62 - hx * 0.75, 0, 1);
      if (f > 0.05) E(hy * 0.05 * (1 - Math.max(0, -hx)) + hy * 0.012, 0.034, 0.1 * (0.42 + 0.58 * f) * Math.min(1, f * 2.2), 0.098, skin);
      if (hx > 0.25) E(0, 0.1, 0.066, 0.04, skin);
      if (big) {
        for (const q of [-1, 1]) if (-q * hy < 0.3) E(q * hx * 0.106, 0.025, 0.013 + 0.01 * Math.abs(hy), 0.027, dark(skin));
        if (hx < 0.25 && s > 60) { g.fillStyle = '#241a1c'; for (const q of [-1, 1]) { const ex = hy * 0.085 + q * 0.04 * -hx; if (Math.abs(ex) < 0.1) { g.beginPath(); g.ellipse(ex, 0.012, 0.012, 0.015, 0, 0, 7); g.fill(); } } g.fillRect(hy * 0.085 - 0.018, 0.072, 0.036 * (0.5 + 0.5 * Math.abs(hx)), 0.007); }
      }
      g.restore();
    }

    return { event, update, ball, ballSkin, shadow, draw };
  };
})();
