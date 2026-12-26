/* OWFootball 11x11 sinov: match mantig'i. 5x5 dagi sim.js dan ajratilgan, ekran haqida hech narsa bilmaydi.
   O'qlar: x maydon bo'ylab (-L..L), y eniga (-W..W), z balandlik. 0-jamoa +x tomonga hujum qiladi.
   Izohlarda "hujum o'qi": s * x, ya'ni jamoaning o'zi hujum qilayotgan tomonga qarab o'lchangan x. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Sim = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const L = 50, W = 32, GW = 3.66, GH = 2.44, DT = 1 / 50, NP = 22, BOX = 16.5, BOXW = 20.15;
  const JOG = 5, SPRINT = 7.8, REACH = 0.9;
  const SKILL = { zarba: 60, pas: 62 };
  // Qiyinlik bo'yicha yordam (oson, o'rta, qiyin)
  const ASSIST = [0.8, 0.5, 0], UREACH = [1.4, 1.15, REACH], DRY = [1, 0.7, 0.3];
  const LAG = [0.75, 0.5, 0.25];
  // Himoya orqasiga pas berilganda chiziqdagi himoyachi burilib olguncha ketadigan qo'shimcha vaqt
  const TURN = [0.55, 0.42, 0.28];
  const REQT = [4, 3, 2], REQK = [2, 1.6, 1.35], REQGATE = [0.14, 0.06, 0], REQWAIT = [0.18, 0.06, 0];
  // To'psiz qancha soniyadan keyin sheriklar o'yinchini izlay boshlaydi va qancha soniyada to'liq kuchga kiradi
  const DRY0 = 30, DRY1 = 25;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hyp = Math.hypot;
  const RAD = Math.PI / 180;

  function rng(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gauss = (m) => {
    const u = 1 - m.rnd(), v = m.rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  // 4-3-3. ln: chiziq (dv darvozabon, h himoya, y yarim himoya, o old)
  const ROLES = ['dv', 'chh', 'mh1', 'mh2', 'ongh', 'tayanch', 'ym1', 'ym2', 'chap', 'old', 'ong'];
  const LINE = ['dv', 'h', 'h', 'h', 'h', 'y', 'y', 'y', 'o', 'o', 'o'];
  const NUM = [1, 3, 4, 5, 2, 6, 8, 14, 11, 9, 7];
  const START = [[-48, 0], [-26, -21], [-31, -7], [-31, 7], [-26, 21], [-20, 0], [-11, -11], [-11, 11], [-4, -21], [-9.5, 0], [-4, 21]];
  const TASKS = [
    { id: 'qaytar', text: "To'pni 2 marta qaytarib oling", need: 2 },
    { id: 'yugur', text: 'Himoya orqasiga 3 marta yuguring', need: 3 },
    { id: 'zona', text: "To'psiz vaqtning 50% ini ideal zonada o'tkazing", need: 50 },
  ];

  /* ---------- Match yaratish ---------- */

  function createMatch(o) {
    o = Object.assign({
      seed: 1, half: 180, role: 'qanot', rel: 50, hero: 1, energy: 80, diff: 1,
      user: true, bot: null, auto: false,
    }, o);
    const m = {
      o, rnd: rng(o.seed), t: 0, clock: 0, half: 1, phase: 'play', phaseT: 0,
      score: [0, 0], P: [], u: o.user ? (o.role === 'hujumchi' ? 9 : 10) : -1,
      b: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, px: 0, py: 0, pz: 0, owner: -1, held: false,
        last: -1, kicker: -1, kickT: -9, kind: '', passTo: -1, rolled: {}, offs: [] },
      ctrl: 0, transT: -99, press: [-1, -1], marks: [{}, {}], icpt: [], brainT: 0, line: [0, 0],
      zone: { x: 0, y: 0, kind: 'joy' }, run: null, runT: -99, req: null, att: 1, shot: null, lastPass: null,
      set: null, setKick: false, cornerT: -99, noOff: false,
      scanT: -99, charge: 0, buf: null, ev: [],
      st: {
        shots: [0, 0], onT: [0, 0], pass: [0, 0], passOk: [0, 0], poss: [0, 0], saves: [0, 0],
        touch: new Array(NP).fill(0), xg: [0, 0], tackles: [0, 0], off: [0, 0], sets: {}, loft: 0, loftOk: 0, thru: 0, thruOk: 0, heads: 0, live: 0,
      },
      us: {
        rating: 6, log: [], touches: 0, touchTimes: [], onBall: 0, off: 0, inZone: 0, req: 0, reqOk: 0,
        goals: 0, assists: 0, key: 0, wins: 0, losses: 0, shots: 0, sprint: 0, scans: 0, decoy: 0,
        zoneHalf: [0, 0], cd: {}, passes: 0, passesOk: 0, passIn: 0, passGot: 0, offside: 0, closed: 0, runs: 0, cues: 0, idle: 0,
      },
    };
    for (let i = 0; i < NP; i++) {
      const team = i < 11 ? 0 : 1, k = i % 11;
      m.P.push({
        i, team, s: team ? -1 : 1, role: ROLES[k], ln: LINE[k], num: NUM[k], x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0,
        fx: team ? -1 : 1, fy: 0, dx: 0, dy: 0, run: false, N: 100, Z: 88, stun: 0, noT: 0, tackT: 0,
        think: m.rnd() * 0.3, pos: m.rnd() * 0.3, spot: null, got: 0, touchT: 0, dash: 0, dashY: 0, dashX: 0,
        shield: false, say: '', sayT: -9, diveT: -9,
      });
    }
    if (m.u >= 0) { m.P[m.u].Z = 40 + 0.6 * o.energy; m.P[m.u].num = 10; }
    m.task = Object.assign({ done: 0, ok: false }, TASKS[Math.floor(m.rnd() * TASKS.length)]);
    kickoff(m, 0);
    return m;
  }

  function kickoff(m, team) {
    for (const p of m.P) {
      let [ax, y] = START[p.i % 11];
      if (p.team === team && p.role === 'old') ax = -0.4;
      p.x = p.px = ax * p.s; p.y = p.py = y; p.vx = p.vy = 0; p.fx = p.s; p.fy = 0;
      p.stun = p.noT = p.tackT = p.dash = 0; p.spot = null; p.shield = false;
    }
    // boshlovchi o'yinchining o'zi bo'lmasin: hujumchi rolida ham to'p AI sherikdan keladi
    let k = m.P.find((p) => p.team === team && p.role === 'old');
    if (k.i === m.u) { const q = m.P[7]; k.x = k.px = -4; k.y = k.py = -8; q.x = q.px = -0.4; q.y = q.py = 0; k = q; }
    Object.assign(m.b, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, px: 0, py: 0, pz: 0, held: false,
      kicker: -1, passTo: -1, kind: '', rolled: {}, offs: [] });
    m.phase = 'play'; m.set = null; m.setKick = false; m.shot = null; m.lastPass = null; m.req = null; m.buf = null; m.charge = 0; m.run = null;
    m.ctrl = team; m.transT = -99; m.trailU = [];
    own(m, k, true);
    k.think = 0.6;
  }

  /* ---------- Yordamchi hisoblar ---------- */

  function nearestOpp(m, x, y, team, skipGK) {
    let d = 99, who = null;
    for (const p of m.P) {
      if (p.team === team || (skipGK && p.ln === 'dv')) continue;
      const q = hyp(p.x - x, p.y - y);
      if (q < d) { d = q; who = p; }
    }
    return { d, p: who };
  }

  // Pas yo'li qanchalik ochiq: 0 yopiq, 1 ochiq. recv: oxirida kutib turgan qabul qiluvchi bor
  function lane(m, x0, y0, x1, y1, team, v, recv) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.max(0.1, hyp(dx, dy));
    let best = 1;
    for (const p of m.P) {
      if (p.team === team) continue;
      const u = clamp(((p.x - x0) * dx + (p.y - y0) * dy) / (len * len), 0, 1);
      if (u <= 0.02) continue;
      const perp = hyp(p.x - (x0 + dx * u), p.y - (y0 + dy * u));
      if (perp > 12) continue;
      if (recv && (1 - u) * len < 1.2) { best = Math.min(best, clamp((perp - 0.5) / 1.4, 0, 1)); continue; }
      const t = (u * len) / v;
      const margin = perp - 0.7 - Math.max(0, t - 0.4) * 5.2;
      best = Math.min(best, clamp((margin + 0.9) / 2, 0, 1));
    }
    return best;
  }
  // Uzoqroq pas tezroq uriladi
  const laneV = (d) => clamp(9 + d * 0.24, 10, 16);

  // Ofsayd chizig'i (hujum o'qida): ikkinchi oxirgi raqib, to'p yoki maydon o'rtasi
  function offLine(m, team) {
    const s = team ? -1 : 1;
    let a = -99, c = -99;
    for (const p of m.P) {
      if (p.team === team) continue;
      const v = s * p.x;
      if (v > a) { c = a; a = v; } else if (v > c) c = v;
    }
    return Math.max(c, s * m.b.x, 0);
  }
  const isOff = (m, p) => p.s * p.x > offLine(m, p.team) + 0.3;

  function xgAt(m, x, y, team, soft) {
    const s = team ? -1 : 1, ax = Math.max(0.3, L - s * x);
    if (ax > 34) return 0;
    const open = Math.atan2(GW - y, ax) - Math.atan2(-GW - y, ax);
    let v = 0.95 * Math.pow(clamp(open / 1.15, 0, 1), 1.75);
    if (soft) return v;
    for (const p of m.P) {
      if (p.team === team || p.ln === 'dv') continue;
      const gx = s * L - x, gy = -y, len = hyp(gx, gy);
      const u = ((p.x - x) * gx + (p.y - y) * gy) / (len * len);
      if (u < 0.02 || u > 1) continue;
      if (hyp(p.x - (x + gx * u), p.y - (y + gy * u)) < 0.8) v *= 0.6;
    }
    return v;
  }

  // d masofaga va tezlikda yetib boradigan boshlang'ich tezlik
  function passSpeed(d, va) {
    let v = va;
    for (let i = 0; i < 24; i++) v += ((1.6 + 0.22 * v) / v) * (d / 24);
    return Math.min(v, 25);
  }

  /* ---------- To'p ---------- */

  function ballPhys(b, dt) {
    const sp = hyp(b.vx, b.vy);
    if (b.z > 0.01 || b.vz > 0.01) {
      b.vz -= 9.81 * dt;
      const k = Math.max(0, 1 - 0.012 * sp * dt);
      b.vx *= k; b.vy *= k;
    } else if (sp > 0) {
      const k = Math.max(0, 1 - ((1.6 + 0.22 * sp) * dt) / sp);
      b.vx *= k; b.vy *= k;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.z < 0) {
      b.z = 0;
      if (b.vz < -1.2) { b.vz *= -0.5; b.vx *= 0.82; b.vy *= 0.82; } else b.vz = 0;
    }
  }

  function kick(m, p, vx, vy, vz, kind, to) {
    const b = m.b;
    b.owner = -1; b.held = false; b.vx = vx; b.vy = vy; b.vz = vz || 0;
    b.kicker = b.last = p.i; b.kickT = m.t; b.kind = kind; b.passTo = to === undefined ? -1 : to; b.rolled = {};
    b.offs = [];
    if (!m.noOff) {
      const ln = offLine(m, p.team);
      for (const q of m.P) if (q.team === p.team && q !== p && q.s * q.x > ln + 0.3) b.offs.push(q.i);
    }
    m.noOff = false; m.setKick = false;
    p.noT = 0.35; p.shield = false;
    if (m.u >= 0 && to === m.u) { m.us.passIn++; m.brainT = 0; }
    m.ev.push({ k: 'kick', i: p.i, v: hyp(vx, vy), x: b.x, y: b.y, z: b.z });
  }

  function own(m, p, quiet) {
    const b = m.b, prev = b.last >= 0 ? m.P[b.last] : null;
    const wasPass = b.kind === 'pas' && b.kicker >= 0 ? m.P[b.kicker] : null;
    if (!quiet && b.offs.includes(p.i) && prev && prev.team === p.team) { offside(m, p); return; }
    b.owner = p.i; b.last = p.i; b.vz = 0; b.z = 0; b.passTo = -1; b.kind = ''; b.offs = [];
    b.held = p.ln === 'dv' && L - Math.abs(p.x) < BOX && Math.abs(p.y) < BOXW;
    p.got = m.t; p.touchT = 0; p.dash = 0;
    // bosim bo'lmasa shoshilmaydi: shu payt sheriklar joy oladi, o'yinchi ochilib to'p so'raydi
    const nd = nearestOpp(m, p.x, p.y, p.team, true).d;
    p.think = nd < 2 ? 0.35 + m.rnd() * 0.4 : nd < 4 ? 1 + m.rnd() * 0.8 : 1.6 + m.rnd() * 1.3; p.dirT = 0;
    p.dir = p.ln === 'dv' ? undefined : freeDir(m, p).a;
    if (quiet) return;
    m.st.touch[p.i]++;
    if (wasPass) {
      if (wasPass.team === p.team && wasPass !== p) {
        m.st.passOk[p.team]++;
        if (b.style) m.st[b.style + 'Ok']++;
        m.lastPass = { from: wasPass.i, to: p.i, t: m.t };
        if (wasPass.i === m.u) m.us.passesOk++;
        if (p.i === m.u) { m.us.passGot++; if (b.style === 'thru') rate(m, 0.15, 'Vaqtida yugurdingiz', 'thru', 5); }
      }
    }
    if (p.team !== m.ctrl) {
      m.ctrl = p.team; m.transT = m.t; m.marks = [{}, {}]; m.press = [-1, -1]; m.brainT = 0; m.run = null;
      m.ev.push({ k: 'turn', team: p.team });
      if (m.u >= 0) {
        if (p.i === m.u) { rate(m, 0.15, "To'pni qaytarib oldingiz", 'win', 2); m.us.wins++; task(m, 'qaytar', 1); }
        else if (prev && prev.i === m.u && p.team === 1) {
          m.us.losses++;
          if (prev.x < -5) rate(m, -0.2, "O'z yarmingizda to'p yo'qotdingiz", 'loss', 3);
        }
      }
    }
    if (p.i === m.u) {
      m.us.touches++; m.us.touchTimes.push(m.clock);
      if (wasPass && wasPass.team === 0 && m.req && m.t - m.req.t < 7) { m.us.reqOk++; m.att = Math.min(1.1, m.att + 0.12); }
      m.req = null; m.run = null;
      m.ev.push({ k: 'mine' });
    }
  }

  /* ---------- Reyting ---------- */

  function rate(m, v, text, key, cd) {
    if (m.u < 0) return;
    if (key) { if (m.us.cd[key] !== undefined && m.t - m.us.cd[key] < cd) return; m.us.cd[key] = m.t; }
    m.us.rating = clamp(m.us.rating + v, 3, 10);
    const row = m.us.log.find((r) => r.text === text);
    if (row) { row.v += v; row.n++; } else m.us.log.push({ text, v, n: 1 });
    m.ev.push({ k: 'rate', v, text });
  }
  function task(m, id, add) {
    if (m.u < 0 || m.task.id !== id || m.task.ok) return;
    m.task.done += add;
    if (m.task.done >= m.task.need) { m.task.ok = true; rate(m, 0.3, "Murabbiy topshirig'i bajarildi"); }
  }

  /* ---------- Standart holatlar: aut, burchak, darvoza zarbasi, ofsayd ---------- */

  const SETT = { aut: 1.5, burchak: 3.2, darvoza: 2, jarima: 1.6 };
  function restart(m, kind, team, x, y) {
    let who = null, bd = 1e9;
    for (const p of m.P) {
      if (p.team !== team || p.i === m.u) continue;
      if (kind === 'darvoza' ? p.ln !== 'dv' : p.ln === 'dv' || (kind === 'burchak' && p.ln === 'h')) continue;
      const d = hyp(p.x - x, p.y - y);
      if (d < bd) { bd = d; who = p; }
    }
    if (m.u >= 0 && team === 1 && m.b.last === m.u) m.us.losses++;
    m.phase = 'set'; m.phaseT = SETT[kind]; m.set = { kind, team, x, y, by: who.i };
    m.st.sets[kind] = (m.st.sets[kind] || 0) + 1;
    if (kind === 'burchak') m.cornerT = m.t + SETT[kind] + 2.5;
    m.ctrl = team; m.transT = -99; m.marks = [{}, {}]; m.press = [-1, -1]; m.brainT = 0; m.run = null; m.req = null; m.buf = null; m.charge = 0; m.shot && settleShot(m, false);
    Object.assign(m.b, { owner: -1, held: false, passTo: -1, kicker: -1, kind: '', offs: [], rolled: {}, style: '' });
    m.ev.push({ k: 'set', kind, team });
  }
  function offside(m, p) {
    m.st.off[p.team]++;
    if (p.i === m.u) { m.us.offside++; rate(m, -0.1, 'Ofsayd', 'off', 3); }
    m.ev.push({ k: 'ofsayd', p: p.i, team: p.team });
    restart(m, 'jarima', 1 - p.team, clamp(p.x, -L + 2, L - 2), p.y);
  }
  // To'p maydondan chiqdi
  function out(m, x, y) {
    const b = m.b, last = b.last >= 0 ? m.P[b.last].team : 0;
    if (Math.abs(y) >= W && Math.abs(x) < L) { restart(m, 'aut', 1 - last, clamp(x, -L + 1, L - 1), Math.sign(y) * W); return; }
    const sx = Math.sign(x), def = sx > 0 ? 1 : 0;
    if (last === def) restart(m, 'burchak', 1 - def, sx * (L - 0.3), (Math.sign(y) || 1) * (W - 0.3));
    else restart(m, 'darvoza', def, sx * (L - 6), (Math.sign(y) || 1) * 5);
  }
  function takeSet(m) {
    const S = m.set, p = m.P[S.by], b = m.b;
    p.x = p.px = S.x - p.s * 0.5; p.y = p.py = S.y + (S.kind === 'aut' ? Math.sign(S.y) * 0.3 : 0); p.vx = p.vy = 0;
    p.fx = S.kind === 'burchak' ? 0 : p.s; p.fy = S.kind === 'burchak' ? -Math.sign(S.y) : 0;
    b.x = S.x; b.y = S.y; b.z = b.vx = b.vy = b.vz = 0;
    m.phase = 'play'; m.setKick = true; m.noOff = S.kind !== 'jarima';
    own(m, p, true); b.held = false; p.think = 0.35; m.brainT = 0;
  }

  /* ---------- Zarba va pas ---------- */

  function shoot(m, p, ty, power) {
    const s = p.s, gx = s * L, d = hyp(gx - p.x, ty - p.y);
    const near = nearestOpp(m, p.x, p.y, p.team, true).d;
    const press = clamp((2.6 - near) / 2, 0, 1);
    const sig = (7.6 - 0.055 * SKILL.zarba) * (1 + 0.35 * press) * RAD;
    const v = 15 + 12 * power, a = Math.atan2(ty - m.b.y, gx - m.b.x) + gauss(m) * sig;
    const t = d / v;
    let zt = 0.3 + power * 1.2 + gauss(m) * (0.25 + d * 0.022);
    if (power > 0.9) zt += 1.1 * ((power - 0.9) / 0.1);
    const vz = Math.max(0, (zt + 4.9 * t * t) / t);
    const xg = xgAt(m, p.x, p.y, p.team);
    logShot(m, p, xg);
    decoy(m, p);
    kick(m, p, Math.cos(a) * v, Math.sin(a) * v, vz, 'zarba');
    m.ev.push({ k: 'shot', team: p.team });
  }
  function logShot(m, p, xg) {
    m.st.shots[p.team]++; m.st.xg[p.team] += xg;
    let assist = -1;
    if (m.lastPass && m.lastPass.to === p.i && m.t - m.lastPass.t < 6) assist = m.lastPass.from;
    m.shot = { by: p.i, team: p.team, xg, t: m.t, assist };
    if (assist === m.u && m.u >= 0) { m.us.key++; rate(m, 0.2, 'Zarbaga olib kelgan pas'); }
    if (p.i === m.u) m.us.shots++;
    else if (m.u >= 0 && p.team === 1 && m.marks[0][m.u] === p.i && hyp(p.x - m.P[m.u].x, p.y - m.P[m.u].y) > 5)
      rate(m, -0.1, "Ushlashingiz kerak bo'lgan raqib zarba berdi", 'mark', 6);
  }
  // Bosh bilan zarba yoki to'pni uzoqlashtirish
  function header(m, p) {
    const b = m.b, near = L - p.s * p.x;
    m.st.heads++;
    if (near < 15 && Math.abs(p.y) < 12) {
      const xg = 0.45 * xgAt(m, p.x, p.y, p.team, true);
      m.lastPass = b.kicker >= 0 && b.kind === 'pas' && m.P[b.kicker].team === p.team ? { from: b.kicker, to: p.i, t: m.t } : null;
      if (m.lastPass) { m.st.pass[p.team] += 0; m.st.passOk[p.team]++; if (b.style) m.st[b.style + 'Ok']++; if (p.i === m.u) m.us.passGot++; }
      if (p.i === m.u) { m.us.touches++; m.us.touchTimes.push(m.clock); }
      m.st.touch[p.i]++;
      logShot(m, p, xg);
      const ty = clamp((m.rnd() < 0.5 ? -1 : 1) * 2.2 + gauss(m) * 1.9, -7, 7), a = Math.atan2(ty - b.y, p.s * L - b.x), v = 13 + m.rnd() * 4;
      kick(m, p, Math.cos(a) * v, Math.sin(a) * v, -b.z * 0.6 + gauss(m) * 1.6, 'zarba');
      m.ev.push({ k: 'shot', team: p.team });
    } else {
      const a = (p.s > 0 ? 0 : Math.PI) + (m.rnd() - 0.5) * 1.5, v = 9 + m.rnd() * 6;
      m.st.touch[p.i]++;
      kick(m, p, Math.cos(a) * v, Math.sin(a) * v, 3.5, 'bosh');
    }
  }

  // Raqibni ergashtirib ketib sherikka joy ochish
  function decoy(m, p) {
    if (m.u < 0 || p.team !== 0 || p.i === m.u) return;
    const u = m.P[m.u];
    if (hyp(u.vx, u.vy) < 3 || hyp(u.x - p.x, u.y - p.y) < 5 || u.x < -8) return;
    if (nearestOpp(m, u.x, u.y, 0, true).d < 3 && nearestOpp(m, p.x, p.y, 0, true).d > 3.4) {
      m.us.decoy++; rate(m, 0.1, 'Sherikka joy ochdingiz', 'decoy', 15);
    }
  }

  // style: '' yerdan, 'thru' himoya orqasiga, 'loft' havodan
  function passTo(m, p, x, y, to, style, over) {
    const b = m.b, d = Math.max(1.5, hyp(x - b.x, y - b.y)), air = style === 'loft' || over;
    const sig = (4.2 - 0.03 * SKILL.pas) * RAD * (air ? 1.25 : style ? 1.05 : 1);
    const a = Math.atan2(y - b.y, x - b.x) + gauss(m) * sig;
    m.st.pass[p.team]++;
    if (style) m.st[style]++;
    if (p.i === m.u) m.us.passes++;
    if (p.i === m.u && p.x < 28 && x > 28) rate(m, 0.1, 'Xavfli zonaga olib kirdingiz', 'zone', 12);
    if (m.u >= 0 && p.team === 1 && m.press[0] === m.u && hyp(p.x - m.P[m.u].x, p.y - m.P[m.u].y) < 3.4 && x > p.x + 3) rate(m, 0.05, 'Raqibni orqaga qaytardingiz', 'press', 10);
    if (m.u >= 0 && p.team === 1 && m.zone.kind === 'yop' && m.yopT > 0.8 && to !== m.zone.man) { m.us.closed++; rate(m, 0.05, "Pas yo'lini yopdingiz", 'yop', 12); }
    decoy(m, p);
    if (air) {
      const t = clamp(d / 17, 0.9, 2.7) * (1 + gauss(m) * 0.03), v = (Math.exp(0.012 * d) - 1) / (0.012 * t);
      kick(m, p, Math.cos(a) * v, Math.sin(a) * v, 4.9 * t, 'pas', to);
    } else {
      const v = passSpeed(d, style ? 7.5 : 6.5);
      kick(m, p, Math.cos(a) * v, Math.sin(a) * v, 0, 'pas', to);
    }
    b.style = style || '';
  }

  // Sherikning tezligini hisobga olib nishon nuqtasi
  function leadPoint(m, from, q, air) {
    const d = hyp(q.x - from.x, q.y - from.y), t = air ? clamp(d / 17, 0.9, 2.7) : d / laneV(d);
    return { x: clamp(q.x + q.vx * t * 0.8, -L + 1, L - 1), y: clamp(q.y + q.vy * t * 0.8, -W + 1, W - 1), d };
  }

  // Himoya orqasiga pas: q yugurib raqib va darvozabondan oldin yetadigan eng yaxshi nuqta.
  // m.o'yinchi yugurmasa ham "yugursa nima bo'ladi" deb hisoblaydi, shuning uchun signal uchun ham shu ishlatiladi
  function thru(m, p, q, ln) {
    const s = q.s, qx = s * q.x;
    if (qx > ln + 0.3 || qx < ln - 15) return null;
    let best = null;
    for (const dx of [5, 8, 12, 16]) for (const dy of [0, -5, 5, -9, 9]) {
      const x = Math.max(qx, ln) + dx, y = q.y * (1 - dx * 0.018) + dy;
      if (x > L - 4 || Math.abs(y) > W - 2) continue;
      const X = s * x, d = hyp(X - p.x, y - p.y);
      if (d < 7 || d > 42) continue;
      const v = passSpeed(d, 7.5), la = lane(m, p.x, p.y, X, y, p.team, laneV(d)), air = la < 0.5 && d > 14;
      const tb = air ? clamp(d / 17, 0.9, 2.7) : (2 * d) / (v + 7.5);
      const sp = Math.max(0, (q.vx * (X - q.x) + q.vy * (y - q.y)) / Math.max(1, hyp(X - q.x, y - q.y)));
      const tq = Math.max(tb * 0.9, hyp(X - q.x, y - q.y) / 7.4 + (sp > 4 ? 0 : 0.45));
      let td = 9;
      for (const r of m.P) {
        if (r.team === p.team) continue;
        const v0 = (r.vx * (X - r.x) + r.vy * (y - r.y)) / Math.max(1, hyp(X - r.x, y - r.y));
        td = Math.min(td, hyp(X - r.x, y - r.y) / 7.2 + (r.ln === 'dv' ? 0.35 : 0.5 + TURN[m.o.diff]) - clamp(v0, -4, 7) * 0.05);
      }
      const mg = td - tq - (air ? 0.15 : 0);
      const sc = Math.min(mg, 1) + 0.5 * (air ? 0.6 : la) + 1.2 * xgAt(m, X, y, p.team, true);
      if (!best || sc > best.sc) best = { sc, x: X, y, mg, la: air ? 0.6 : la, d, air };
    }
    return best;
  }

  /* ---------- AI: to'p bilan qaror ---------- */

  function freeDir(m, p) {
    const ga = Math.atan2(-p.y * (p.s * p.x > L - 24 ? 1 : 0.25), p.s * L - p.x);
    let sc = -9, a = ga;
    for (const off of [0, 28, -28, 58, -58, 95, -95, 150]) {
      const c = ga + off * RAD, cx = Math.cos(c), cy = Math.sin(c);
      if (Math.abs(p.x + cx * 6) > L - 1 || Math.abs(p.y + cy * 6) > W - 1) continue;
      let free = 5.5;
      for (const q of m.P) {
        if (q.team === p.team) continue;
        const u = clamp((q.x - p.x) * cx + (q.y - p.y) * cy, 0, 6);
        free = Math.min(free, hyp(q.x - (p.x + cx * u), q.y - (p.y + cy * u)));
      }
      const s = free / 5.5 - Math.abs(off) / 260;
      if (s > sc) { sc = s; a = c; }
    }
    return { a, sc };
  }

  function decide(m, p) {
    const s = p.s, gk = p.ln === 'dv', set = m.setKick, ax = s * p.x;
    const near = set ? 9 : nearestOpp(m, p.x, p.y, p.team, true).d, hold = m.t - p.got;
    const noise = () => (m.rnd() - 0.5) * (p.team === 1 ? [0.34, 0.2, 0.1][m.o.diff] : 0.2);
    let best = { u: -1, k: 'yur' };

    if (!gk && !set) {
      const fd = freeDir(m, p), bd = fd.sc;
      p.dir = fd.a;
      // oldi ochiq bo'lsa to'pni olib yuradi: himoya orqaga chekinadi, hujum shunday siljiydi
      let ahead = 14;
      for (const q of m.P) if (q.team !== p.team && s * (q.x - p.x) > -0.5) { const dx = s * (q.x - p.x), dy = Math.abs(q.y - p.y); if (dy < 2.5 + dx * 0.35) ahead = Math.min(ahead, hyp(dx, dy)); }
      best = { u: 0.3 + 0.3 * bd + 0.34 * clamp((ahead - 4) / 8, 0, 1) - 0.05 * hold - (near < 1.4 ? 0.12 : 0) - (ax < -30 ? 0.06 : 0) + noise(), k: 'yur' };
      const xg = xgAt(m, p.x, p.y, p.team);
      const us = xg * 2.6 + (xg > 0.24 ? 0.25 : 0) + (ax > L - 27 && Math.abs(p.y) < 15 ? 0.26 : 0) + noise();
      if (xg > 0.03 && us > best.u) best = { u: us, k: 'zarba' };
    }

    let mine = null;
    const asked = p.team === 0 && m.req && m.t - m.req.t < REQT[m.o.diff];
    const dry = m.u >= 0 ? DRY[m.o.diff] * clamp((m.clock - (m.us.touches ? m.us.touchTimes[m.us.touches - 1] : 0) - DRY0) / DRY1, 0, 1) : 0;
    const ln0 = offLine(m, p.team), patient = !gk && !set && near >= 1.4 && hold < 2.8;
    const wide = ax > 28 && Math.abs(p.y) > 11, corner = set && m.set && m.set.kind === 'burchak';
    for (const q of m.P) {
      if (q.team !== p.team || q === p) continue;
      if (q.ln === 'dv' && (near > 2.4 || ax > -8 || set)) continue;
      const isU = q.i === m.u, off = !m.noOff && s * q.x > ln0 + 0.3 + (q.dash > 0 ? m.rnd() * 1.2 : 0);
      if (off) { if (isU) mine = { ln: 0, open: 0, off: true }; continue; }
      const opts = [];
      // 1. yerdan oyoqqa
      const tp = leadPoint(m, p, q);
      if (tp.d >= 3 && tp.d <= 40 && !corner) {
        const ln = lane(m, p.x, p.y, tp.x, tp.y, p.team, laneV(tp.d), isU);
        const open = clamp(nearestOpp(m, tp.x, tp.y, p.team, true).d / 6, 0, 1), prog = clamp((s * (tp.x - p.x)) / 24, -0.7, 1);
        let u = Math.pow(ln, 1.4) * (0.22 + 0.4 * open + (0.16 + 0.2 * clamp((ax + 15) / 40, 0, 1)) * prog + 0.9 * xgAt(m, tp.x, tp.y, p.team)) - Math.max(0, tp.d - 24) * 0.008;
        if (open < 0.4) u -= 0.35 * (0.4 - open) / 0.4; // yelkasida raqib turgan sherik
        if (near < 1.6) u += 0.1 * ln;
        else if (near > 3 && prog < 0.12) u -= 0.16; // shoshilinch bo'lmasa orqaga o'ynamaydi
        opts.push({ u, ln, open, tp, style: '', gate: near < 1.3 ? 0.45 : 0.68 });
      }
      // 2. havodan: uzoqdagi bo'sh sherikka, qanotdan jarima maydoniga
      const box = wide && s * q.x > L - 15 && Math.abs(q.y) < 11;
      if ((tp.d > 20 && tp.d < 52) || (box && tp.d > 9) || corner) {
        const lp = leadPoint(m, p, q, true), open = clamp(nearestOpp(m, lp.x, lp.y, p.team, true).d / 6, 0, 1), prog = clamp((s * (lp.x - p.x)) / 30, -0.7, 1);
        const inBox = s * lp.x > L - 16 && Math.abs(lp.y) < 12;
        if (corner ? inBox : box || open > 0.55) {
          const u = box || corner ? 0.46 + 0.25 * open + 0.6 * xgAt(m, lp.x, lp.y, p.team, true) : -0.1 + 0.34 * open + 0.3 * prog;
          opts.push({ u, ln: 0.4 + 0.6 * open, open, tp: lp, style: 'loft', gate: 0 });
        }
      }
      // 3. himoya orqasiga: sherik yugurayotgan bo'lsa
      const going = s * q.vx > 3.2 || (isU && asked && m.req.through) || q.dash > 0;
      if (!set && going && (q.ln === 'o' || q.ln === 'y')) {
        const h = thru(m, p, q, ln0);
        if (h && h.la > 0.45 && h.mg > (isU ? -0.25 : 0.1))
          opts.push({ u: 0.44 + 0.3 * clamp(h.mg, 0, 1) + 0.9 * xgAt(m, h.x, h.y, p.team, true), ln: h.la, open: 1, tp: h, style: 'thru', gate: 0.45 });
      }
      for (const c of opts) {
        let u = c.u;
        const runU = isU && c.style === 'thru';
        if (patient && !runU) u -= 0.55 * (1 - hold / 2.8) * (isU ? (asked ? 1 - m.req.w : 1 - dry) : 1);
        if (q.ln === 'dv') u *= 0.5;
        if (isU) {
          const k = (0.6 + (0.8 * m.o.rel) / 100) * m.o.hero * m.att * (asked ? 1 + (REQK[m.o.diff] - 1) * m.req.w : 1) * (1 + 0.6 * dry);
          u *= k > 1 ? 1 + (k - 1) * clamp((c.ln - 0.35) / 0.4, 0, 1) : k;
          if (!mine || c.ln > mine.ln) mine = { ln: c.ln, open: c.open };
        } else if (asked && near > 1.3) u -= REQWAIT[m.o.diff] * m.req.w;
        u += noise() * 0.6;
        const gate = c.gate - (isU ? Math.max(0.14 * dry, asked ? REQGATE[m.o.diff] : 0) : 0);
        if ((c.style === 'loft' || c.ln > gate) && u > best.u) best = { u, k: 'pas', q, tp: c.tp, style: c.style };
      }
    }

    // To'p so'ralgan bo'lsa, sherik javob beradi
    if (m.req && !m.req.ans && p.team === 0 && m.u >= 0) {
      m.req.ans = true;
      if (best.k === 'pas' && best.q.i === m.u) say(m, p, 'Ol!');
      else {
        say(m, p, mine && mine.off ? 'Ofsaydsan!' : m.o.diff === 0 && best.k !== 'zarba' ? 'Ochil!' : !mine || mine.open < 0.4 ? 'Yopiqsan!' : mine.ln < 0.35 ? "Yo'l yopiq!" : best.k === 'zarba' ? 'Zarba!' : 'Kut!');
        if (m.o.diff > 0 && (!mine || mine.open < 0.4)) m.att = Math.max(0.7, m.att - 0.08);
      }
    }

    if (!gk && !set && ax < -27 && near < 1.7 && best.k !== 'zarba' && best.u < 0.42) {
      const a = (s > 0 ? 0 : Math.PI) + (p.y > 0 ? 1 : -1) * s * (0.3 + m.rnd() * 0.7), v = 14 + m.rnd() * 6;
      m.st.clear = (m.st.clear || 0) + 1;
      kick(m, p, Math.cos(a) * v, Math.sin(a) * v, 6 + m.rnd() * 3, 'bosh');
    } else if (best.k === 'zarba') {
      const g = m.P[p.team ? 0 : 11];
      const side = g.y > 0.4 ? -1 : g.y < -0.4 ? 1 : m.rnd() < 0.5 ? -1 : 1;
      shoot(m, p, side * (2 + m.rnd() * 1.1), 0.45 + m.rnd() * 0.4);
    } else if (best.k === 'pas') {
      passTo(m, p, best.tp.x, best.tp.y, best.q.i, best.style, best.tp.air);
      if (best.q.i === m.u) { say(m, p, best.style === 'thru' ? 'Yugur!' : 'Ol!'); m.ev.push({ k: 'sizga' }); }
    }
    p.think = 0.16 + m.rnd() * 0.14;
  }

  // O'yinchiga pas yo'li: 0 yopiq .. 1 ochiq. HUD, chiziq rangi va botlar bitta shu hisobdan foydalanadi
  function laneToUser(m) {
    const o = m.b.owner >= 0 ? m.P[m.b.owner] : null, u = m.P[m.u];
    if (!o || o.team !== 0 || o === u || (!m.noOff && isOff(m, u))) return 0;
    const d = hyp(u.x - o.x, u.y - o.y);
    if (d > 40) return 0;
    return lane(m, o.x, o.y, u.x, u.y, 0, laneV(d), true);
  }
  const isOpen = (m) => laneToUser(m) > 0.65;

  function say(m, p, text) { p.say = text; p.sayT = m.t; }

  /* ---------- AI: to'psiz joylashuv ---------- */

  // Hujumdagi va himoyadagi joy. bx: to'p shu jamoaning hujum o'qida qayerda
  function slot(m, p) {
    const s = p.s, bx = s * m.b.x, by = m.b.y, sd = p.i % 11 <= 3 && p.role !== 'mh2' ? -1 : 1;
    const side = p.role === 'chh' || p.role === 'mh1' || p.role === 'ym1' || p.role === 'chap' ? -1 : p.role === 'old' || p.role === 'tayanch' ? 0 : 1;
    void sd;
    const same = side && Math.sign(by) === side, corner = m.t < m.cornerT;
    let ax, y;
    if (p.team === m.ctrl) {
      if (corner && bx > L - 30) {
        const sg = Math.sign(m.set ? m.set.y : by) || 1;
        const at = { old: [L - 6, 0.5], mh1: [L - 9, 4], mh2: [L - 10, -4], ym1: [L - 17, -side * 3], ym2: [L - 19, 5], tayanch: [L - 30, 0], chh: [2, -9], ongh: [2, 9] }[p.role];
        if (at) { ax = at[0]; y = at[1] * (p.ln === 'h' && ax < 10 ? 1 : -sg); } else { ax = L - 7; y = same ? -sg * -9 : -sg * 7; }
        return { x: ax * s, y };
      }
      const cap = m.line[p.team] - 0.9;
      if (p.role === 'mh1' || p.role === 'mh2') { ax = clamp(bx - 14, -38, 6); y = side * 9 + by * 0.2; }
      else if (p.ln === 'h') { ax = clamp(bx + (same ? 3 : -8), -34, 27); y = side * (same ? 25 : 18); }
      else if (p.role === 'tayanch') { ax = clamp(bx - 9, -30, 21); y = by * 0.35; }
      else if (p.ln === 'y') { ax = clamp(bx + 9, -24, 34); y = side * 11 + by * 0.25; }
      else if (p.role === 'old') { ax = clamp(bx + 23, -4, L - 7); y = clamp(by * 0.25, -8, 8); }
      else { ax = clamp(bx + 15, -14, L - 8); y = side * (!same && bx > 18 ? 11 : 23); }
      if (p.ln === 'o') ax = Math.min(ax, Math.max(cap, bx - 2));
    } else {
      // blok: himoya chizig'i to'pdan taxminan 23 m orqada, qolganlar shunga tizilib turadi
      const ln = clamp(bx * 0.72 - 22, -L + 6.5, -8);
      if (p.role === 'mh1' || p.role === 'mh2') { ax = ln; y = side * 5.5 + by * 0.38; }
      else if (p.ln === 'h') { ax = ln + 1; y = side * 15.5 + by * 0.38; }
      else if (p.role === 'tayanch') { ax = ln + 9; y = by * 0.55; }
      else if (p.ln === 'y') { ax = ln + 14; y = side * 9.5 + by * 0.45; }
      else if (p.role === 'old') { ax = clamp(ln + 32, -14, 22); y = by * 0.4; }
      else { ax = ln + 19; y = side * 17 + by * 0.3; }
    }
    return { x: ax * s, y: clamp(y, -W + 2, W - 2) };
  }

  function spotScore(m, p, x, y, sl) {
    const b = m.b, isU = p.i === m.u, d = hyp(x - b.x, y - b.y), op = Math.min(8, nearestOpp(m, x, y, p.team, true).d) / 8;
    let sc = 1.1 * op + (isU ? 2.2 : 0.95) * (d < 40 ? lane(m, b.x, b.y, x, y, p.team, laneV(d), isU) : 0) + 0.7 * xgAt(m, x, y, p.team, true);
    sc -= (isU ? 0.035 : 0.05) * hyp(x - sl.x, y - sl.y) + 0.022 * hyp(x - p.x, y - p.y);
    if (d < 8) sc -= 0.5;
    if (d > 32) sc -= 0.02 * (d - 32);
    for (const q of m.P) if (q.team === p.team && q !== p && q.ln !== 'dv' && hyp(q.x - x, q.y - y) < 7) sc -= 0.35;
    return sc;
  }

  // Bo'sh joy qidirish. AI ham, o'yinchining "ideal zona"si ham shu bitta funksiyadan
  function findSpot(m, p) {
    const sl = slot(m, p), cap = m.t < m.cornerT ? L : Math.max(m.line[p.team] - 0.7, p.s * m.b.x);
    const fix = (x) => p.s * clamp(p.s * x, -L + 2, Math.min(L - 3, cap));
    let best = null, bs = -99;
    if (p.spot) { best = { x: fix(p.spot.x), y: p.spot.y }; bs = spotScore(m, p, best.x, best.y, sl) + 0.16; }
    for (let r = 0; r < 3; r++) {
      const n = r ? 8 : 1, rad = (p.i === m.u ? [0, 5, 10] : [0, 4, 8])[r];
      for (let k = 0; k < n; k++) {
        const a = (k * Math.PI) / 4 + r * 0.4;
        const x = fix(sl.x + Math.cos(a) * rad), y = clamp(sl.y + Math.sin(a) * rad, -W + 1.5, W - 1.5);
        const sc = spotScore(m, p, x, y, sl);
        if (sc > bs) { bs = sc; best = { x, y }; }
      }
    }
    p.spot = best;
    return best;
  }

  // Raqibni ushlash nuqtasi: darvoza tomonda, to'p uzoq bo'lsa erkinroq
  function markPoint(m, p, a) {
    if (a.i === m.u && m.trailU && m.trailU.length) a = m.trailU[0];
    const gx = -p.s * L, d = Math.max(0.1, hyp(gx - a.x, a.y)), bd = Math.max(0.1, hyp(m.b.x - a.x, m.b.y - a.y));
    const far = clamp(1.5 + bd * 0.16, 2.3, 7);
    return {
      x: clamp(a.x + ((gx - a.x) / d) * far + ((m.b.x - a.x) / bd) * 0.9, -L + 1, L - 1),
      y: clamp(a.y + (-a.y / d) * far + ((m.b.y - a.y) / bd) * 0.9, -W + 0.6, W - 0.6),
    };
  }

  function teamBrain(m) {
    const b = m.b, own_ = b.owner >= 0 ? m.P[b.owner] : null;
    m.icpt = [];
    m.line = [offLine(m, 0), offLine(m, 1)];
    if (!own_ && !m.set) {
      // to'p yo'lini oldindan hisoblash; maydondan chiqqan joyida to'xtaydi
      const c = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz }, path = [];
      for (let k = 0; k <= 45; k++) {
        if (Math.abs(c.x) > L || Math.abs(c.y) > W) break;
        path.push([c.x, c.y, c.z]); for (let j = 0; j < 5; j++) ballPhys(c, DT);
      }
      const e = path[path.length - 1] || [b.x, b.y];
      for (const p of m.P) {
        let r = { t: 9, x: e[0], y: e[1] };
        for (let k = 0; k < path.length; k++) {
          const t = k * 0.1, need = Math.max(0, hyp(path[k][0] - p.x, path[k][1] - p.y) - 0.6) / 7 + 0.06;
          if (path[k][2] < 1.25 && need <= t) { r = { t, x: path[k][0], y: path[k][1] }; break; }
        }
        if (r.t === 9) r.t = 5 + hyp(e[0] - p.x, e[1] - p.y) / 7;
        r.x = clamp(r.x, -L + 0.5, L - 0.5); r.y = clamp(r.y, -W + 0.4, W - 0.4);
        m.icpt[p.i] = r;
      }
    }
    for (let tm = 0; tm < 2; tm++) {
      if (tm === m.ctrl) { m.press[tm] = -1; continue; }
      const s = tm ? -1 : 1, bx = s * b.x, car = own_ && own_.team !== tm ? own_ : null;
      const def = m.P.filter((p) => p.team === tm && p.ln !== 'dv');
      let pr = -1;
      if (car && !car.held && car.ln !== 'dv' && !m.setKick) {
        let bd = 99;
        for (const p of def) {
          if (bx > 16 && p.ln === 'h') continue; // himoya chizig'i oldinga chiqib ketmaydi
          const goalSide = (p.x - car.x) * s < 0.5 ? 0 : 3;
          // o'yinchiga bosim vazifasi ko'proq beriladi: himoyadagi payt ham mashg'ulot bo'lsin
          const d = hyp(p.x - b.x, p.y - b.y) + goalSide - (m.press[tm] === p.i ? 1.6 : 0) - (p.i === m.u && bx > -22 ? 4.5 : 0);
          if (d < bd) { bd = d; pr = p.i; }
        }
      }
      m.press[tm] = pr;
      // xavflilaridan boshlab har raqibga eng qulay himoyachi
      const att = m.P.filter((p) => p.team !== tm && p.ln !== 'dv' && p !== car && s * p.x < 6 && s * p.x < bx + 14)
        .sort((a, c) => hyp(a.x + s * L, a.y) - hyp(c.x + s * L, c.y));
      const mk = {}, sl = def.map((p) => slot(m, p)), busy = {};
      for (const a of att) {
        let bk = -1, bc = 13;
        def.forEach((p, k) => {
          if (busy[k] || p.i === pr || p.role === 'old' || (p.ln === 'o' && a.ln !== 'h')) return;
          const c = hyp(sl[k].x - a.x, sl[k].y - a.y) + 0.3 * hyp(p.x - a.x, p.y - a.y) - (m.marks[tm][p.i] === a.i ? 3 : 0);
          if (c < bc) { bc = c; bk = k; }
        });
        if (bk >= 0) { busy[bk] = 1; mk[def[bk].i] = a.i; }
      }
      m.marks[tm] = mk;
    }
    if (m.u >= 0) userZone(m, own_);
  }

  function userZone(m, own_) {
    const u = m.P[m.u], b = m.b;
    let z;
    if (m.run && (m.t > m.run.end || m.ctrl !== 0 || own_ === u)) m.run = null;
    if (own_ === u) z = { x: u.x, y: u.y, kind: 'top' };
    else if (!own_ && !m.set && m.icpt[m.u] && b.passTo === m.u) z = { x: m.icpt[m.u].x, y: m.icpt[m.u].y, kind: 'qabul' };
    else if (!own_ && !m.set && m.icpt[m.u] && b.passTo < 0 && !b.offs.includes(m.u) && m.P.every((p) => p.team !== 0 || p === u || m.icpt[p.i].t >= m.icpt[m.u].t) && m.icpt[m.u].t < 4)
      z = { x: m.icpt[m.u].x, y: m.icpt[m.u].y, kind: 'boshtop' };
    else if (m.ctrl === 0) {
      cue(m, u, own_);
      const off = u.x > m.line[0] + 0.3 && !m.set && m.t > m.cornerT;
      if (m.run) z = { x: m.run.x, y: m.run.y, kind: 'yoriq' };
      else if (off) z = { x: m.line[0] - 1.5, y: u.y, kind: 'ofsayd' };
      else {
        const sp = findSpot(m, u);
        z = { x: sp.x, y: sp.y, kind: m.t < m.cornerT ? 'burchak' : m.t - m.transT < 4 && m.transT > 0 ? 'qarshi' : 'joy' };
      }
    } else if (m.press[0] === m.u) z = { x: b.x, y: b.y, kind: 'bosim' };
    else {
      const a = m.P[m.marks[0][m.u]];
      if (a) { const q = markPoint(m, u, a); z = { x: q.x, y: q.y, kind: 'ushla', man: a.i }; }
      else z = shape(m, u);
    }
    m.zone = z;
  }

  // Himoyada vazifasiz old chiziq: o'z joyida turib, to'pdan yaqin raqibga pas yo'lini to'sadi
  function shape(m, u) {
    const sl = slot(m, u), b = m.b;
    let who = null, bd = 16;
    for (const q of m.P) {
      if (q.team === u.team || q.i === b.owner || q.ln === 'dv') continue;
      const d = hyp(q.x - sl.x, q.y - sl.y);
      if (d < bd) { bd = d; who = q; }
    }
    if (!who) return { x: sl.x, y: sl.y, kind: 'shakl' };
    // to'p bilan raqib orasidagi chiziqda, o'z joyingizga eng yaqin nuqta
    const dx = who.x - b.x, dy = who.y - b.y, k = clamp(((sl.x - b.x) * dx + (sl.y - b.y) * dy) / Math.max(1, dx * dx + dy * dy), 0.35, 0.8);
    return { x: b.x + dx * k, y: b.y + dy * k, kind: 'yop', man: who.i };
  }

  // Himoya orqasiga yugurish signali: sherik bo'sh, siz chiziqda, ortda joy bor
  function cue(m, u, own_) {
    if (m.run || !own_ || own_.team !== 0 || own_ === u || own_.held || m.setKick || m.t - m.runT < 9) return;
    if (own_.x < -30 || own_.ln === 'dv' || nearestOpp(m, own_.x, own_.y, 0, true).d < 1.6 || u.x > m.line[0] + 0.2 || u.x < m.line[0] - 15 || m.line[0] > L - 13) return;
    const h = thru(m, own_, u, m.line[0]);
    if (!h || h.mg < -0.12 || h.la < 0.45) return;
    m.run = { x: h.x, y: h.y, end: m.t + 2.8, from: own_.i, t: m.t, line: m.line[0], done: false };
    m.runT = m.t; m.us.cues++;
    m.ev.push({ k: 'yugur' });
  }

  function goTo(p, x, y, sprint, stop) {
    const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy);
    if (d < (stop || 0.35)) { p.dx = p.dy = 0; p.run = false; return d; }
    const k = Math.min(1, d / 1.2);
    p.dx = (dx / d) * k; p.dy = (dy / d) * k;
    p.run = !!sprint && p.N > 12;
    return d;
  }

  function aiMove(m, p, dt) {
    const b = m.b, own_ = b.owner >= 0 ? m.P[b.owner] : null, u = m.u, s = p.s;
    if (m.set && m.phase === 'set' && m.set.by === p.i) { goTo(p, m.set.x - s * 0.5, m.set.y, true, 0.3); return; }
    if (own_ === p) {
      if (b.held || m.setKick) {
        p.dx = p.dy = 0;
        if ((b.held ? m.t - p.got > 1 : true) && (p.think -= dt) <= 0) {
          decide(m, p);
          if (b.owner === p.i && m.t - p.got > 2.4) longBall(m, p);
        }
        return;
      }
      p.dirT = (p.dirT || 0) - dt;
      if (p.dirT <= 0) {
        p.dir = freeDir(m, p).a; p.dirT = 0.25;
        if (p.think > 0.3 && nearestOpp(m, p.x, p.y, p.team, true).d < 1.8) p.think = 0.3;
        if (p.think > 0.1 && xgAt(m, p.x, p.y, p.team) > 0.09) p.think = 0.1;
      }
      if ((p.think -= dt) <= 0) decide(m, p);
      if (b.owner !== p.i) return;
      const a = p.dir === undefined ? Math.atan2(-p.y, s * L - p.x) : p.dir;
      p.dx = Math.cos(a); p.dy = Math.sin(a);
      p.run = nearestOpp(m, p.x, p.y, p.team, true).d > 3 && p.N > 35 && s * p.x < L - 13;
      if (p.ln === 'dv') { p.dx = p.dy = 0; }
      return;
    }
    if (p.ln === 'dv') { keeper(m, p, own_); return; }

    if (!own_ && !m.set) {
      const ic = m.icpt[p.i];
      const slow = b.kicker >= 0 && m.P[b.kicker].team !== p.team && m.t - b.kickT < (p.team === 1 ? [0.5, 0.38, 0.28][m.o.diff] : 0.38) + (b.style === 'thru' && p.ln === 'h' ? TURN[m.o.diff] : 0);
      if (ic && !slow && !b.offs.includes(p.i)) {
        let go = b.passTo === p.i;
        if (!go) {
          go = true;
          let ahead = 0;
          for (const q of m.P) {
            if (q.team !== p.team || q === p || q.ln === 'dv' || !m.icpt[q.i]) continue;
            if (m.icpt[q.i].t < ic.t - 0.001) {
              if (q.i === u && m.o.bot !== 'ai') {
                const d = hyp(ic.x - q.x, ic.y - q.y) || 1;
                if (((ic.x - q.x) * q.vx + (ic.y - q.y) * q.vy) / d > 1.2) ahead++;
              } else ahead++;
            }
          }
          if (ahead) go = false;
          if (b.passTo >= 0 && m.P[b.passTo].team === p.team && b.passTo !== p.i) go = false;
        }
        if (go) { goTo(p, ic.x, ic.y, hyp(ic.x - p.x, ic.y - p.y) > 2, 0.1); return; }
      }
    }

    if (p.team === m.ctrl) {
      // himoya orqasiga yugurish
      if (p.dash > 0) {
        p.dash -= dt;
        goTo(p, p.dashX, p.dashY, true);
        return;
      }
      if (p.ln === 'o' && own_ && own_ !== p && !own_.held && !m.setKick && m.t > m.cornerT && m.rnd() < dt * 0.35) {
        const ln = m.line[p.team];
        if (ln < L - 15 && s * own_.x > -28 && s * p.x < ln && nearestOpp(m, own_.x, own_.y, p.team, true).d > 2.2) {
          const h = thru(m, own_, p, ln);
          if (h && h.mg > 0.15 && h.la > 0.5) { p.dash = 1.5; p.dashX = h.x; p.dashY = h.y; own_.think = Math.min(own_.think, 0.35 + m.rnd() * 0.3); return; }
        }
      }
      if ((p.pos -= dt) <= 0) { findSpot(m, p); p.pos = 0.35 + m.rnd() * 0.25; }
      const sp = p.spot || slot(m, p), d = hyp(sp.x - p.x, sp.y - p.y);
      goTo(p, sp.x, sp.y, d > 9 || (m.t - m.transT < 5 && d > 4) || (m.set && m.set.kind === 'burchak' && d > 4), 0.6);
      return;
    }
    const mk = m.marks[p.team][p.i];
    let pressing = m.press[p.team] === p.i;
    // o'yinchi bosimni tashlab ketsa, xavfli joyda sherik yordamga keladi
    if (!pressing && u >= 0 && p.team === 0 && m.press[0] === u && own_ && b.x < 22) {
      const pu = m.P[u];
      if (hyp(pu.x - b.x, pu.y - b.y) > 3.5) {
        let near = true;
        for (const q of m.P) if (q.team === 0 && q !== p && q.i !== u && q.ln !== 'dv' && hyp(q.x - b.x, q.y - b.y) < hyp(p.x - b.x, p.y - b.y)) near = false;
        pressing = near;
      }
    }
    if (pressing && own_ && !m.setKick) {
      const gx = -s * L, gd = Math.max(0.1, hyp(gx - b.x, b.y)), d = hyp(p.x - b.x, p.y - b.y);
      // o'rta chiziqda masofa saqlab kutadi, darvozasiga yaqin yoki raqib uzoq ushlab tursa kurashga kiradi
      const engage = s * b.x < -14 || m.t - own_.got > 1.7 + (p.i % 3) * 0.4, off = engage ? (d > 2.4 ? 1.1 : 0.35) : s * b.x > 12 ? 2.8 : 2;
      goTo(p, b.x + ((gx - b.x) / gd) * off + own_.vx * 0.18, b.y + (-b.y / gd) * off + own_.vy * 0.18, d > 2.6, 0.15);
      if (d < 1.2 && p.tackT <= 0) {
        const r = p.team === 1 ? [0.6, 1, 1.7][m.o.diff] : 1;
        if (m.rnd() < r * dt) tackle(m, p, false);
      }
      return;
    }
    if (mk !== undefined) {
      const q = markPoint(m, p, m.P[mk]);
      // chiziqdan ortda qolgan hujumchi ofsaydda, himoyachi u bilan orqaga ketmaydi
      if (p.ln === 'h' && own_) { const lo = s * slot(m, p).x - 4; if (s * q.x < lo) q.x = s * lo; }
      goTo(p, q.x, q.y, hyp(q.x - p.x, q.y - p.y) > 3);
      return;
    }
    const sl = slot(m, p), d = hyp(sl.x - p.x, sl.y - p.y);
    goTo(p, sl.x, sl.y, d > 9 || (m.t - m.transT < 4 && d > 5), 0.7);
  }

  function longBall(m, p) {
    let q = null, bd = -99;
    for (const r of m.P) {
      if (r.team !== p.team || r === p || r.ln === 'dv' || (!m.noOff && isOff(m, r))) continue;
      const d = nearestOpp(m, r.x, r.y, p.team, true).d, far = hyp(r.x - p.x, r.y - p.y), sc = d - Math.max(0, far - 45) * 0.5 - (far < 12 ? 4 : 0) + 0.06 * p.s * (r.x - p.x);
      if (sc > bd) { bd = sc; q = r; }
    }
    const t = leadPoint(m, p, q, true);
    passTo(m, p, t.x, t.y, q.i, 'loft');
    if (q.i === m.u) m.ev.push({ k: 'sizga' });
  }

  function keeper(m, p, own_) {
    const b = m.b, gx = -p.s * L, toGoal = -p.s * b.vx;
    p.dive = false;
    if (!own_ && !m.set && toGoal > 6) {
      const tc = Math.abs((gx + p.s * 0.6 - b.x) / b.vx), yc = b.y + b.vy * tc;
      const react = p.team === 1 ? [0.32, 0.26, 0.2][m.o.diff] : 0.26;
      if (tc < 1.5 && Math.abs(yc) < GW + 1) {
        if (m.t - b.kickT > react) {
          const dy = yc - p.y;
          p.dx = 0; p.dy = clamp(dy / 0.25, -1, 1); p.run = false; p.dive = Math.abs(dy) > 0.8; p.diveT = p.dive ? m.t : p.diveT;
        } else { p.dx = 0; p.dy = 0; }
        return;
      }
    }
    const ic = m.icpt[p.i];
    if (!own_ && !m.set && ic && L - Math.abs(ic.x) < BOX && Math.abs(ic.y) < 18 && Math.sign(ic.x) === Math.sign(gx)) {
      let first = true;
      for (const q of m.P) if (q !== p && m.icpt[q.i] && m.icpt[q.i].t < ic.t - 0.05 && !b.offs.includes(q.i)) first = false;
      if (first) { goTo(p, ic.x, ic.y, true, 0.1); return; }
    }
    const d = Math.max(0.1, hyp(b.x - gx, b.y)), o = clamp(d * 0.13, 0.9, 6);
    goTo(p, gx + ((b.x - gx) / d) * o, clamp((b.y / d) * o * 1.2, -3, 3), false, 0.12);
  }

  /* ---------- Kurash ---------- */

  function tackle(m, p, user, auto) {
    const b = m.b;
    p.tackT = user && !auto ? 0.55 : 0.8;
    if (b.owner < 0 || b.held || m.setKick) return false;
    const o = m.P[b.owner];
    if (o.team === p.team) return false;
    const db = hyp(p.x - b.x, p.y - b.y), od = hyp(o.x - b.x, o.y - b.y);
    if (db > (user ? 1.7 : 1.25)) return false;
    // o'zi aniq paytda bosilgan F avtomatik urinishdan kuchliroq
    let pr = user ? (auto ? [0.3, 0.24, 0.18][m.o.diff] : 0.6) : p.team === 1 ? [0.22, 0.3, 0.4][m.o.diff] : 0.3;
    pr += clamp(od - db, -0.5, 0.7) * 0.4;
    if (o.shield) pr -= 0.24;
    const dd = Math.max(0.1, hyp(p.x - o.x, p.y - o.y));
    if (((p.x - o.x) * o.fx + (p.y - o.y) * o.fy) / dd < -0.3) pr -= 0.16;
    m.ev.push({ k: 'tackle', i: p.i });
    if (m.rnd() < clamp(pr, 0.05, 0.85)) {
      m.st.tackles[p.team]++;
      o.stun = 0.35; o.noT = 0.45;
      if (m.rnd() < 0.6) { b.owner = -1; own(m, p); }
      else {
        const a = Math.atan2(p.y - o.y, p.x - o.x) + (m.rnd() - 0.5) * 1.6;
        b.owner = -1; b.vx = Math.cos(a) * 4.5; b.vy = Math.sin(a) * 4.5; b.last = o.i; b.kind = ''; b.passTo = -1; b.kickT = m.t; b.kicker = -1; b.rolled = {}; b.offs = [];
      }
      return true;
    }
    p.stun = user ? 0.4 : 0.5;
    return false;
  }

  /* ---------- O'yinchi ---------- */

  // Probel bosib turilganda qayerga borish kerak: raqibini ushlaydi, to'p unga ketsa oldini oladi,
  // to'p unda bo'lsa darvoza tomondan yaqinlashadi va payti kelganda o'zi tortib oladi
  function autoDef(m, p) {
    const b = m.b, z = m.zone;
    if (m.ctrl !== 1 || b.held) return null;
    if (z.kind === 'ushla' || z.kind === 'yop') m.myMan = z.man;
    if (m.phase === 'play' && !m.setKick) {
      const o = b.owner >= 0 ? m.P[b.owner] : null, gd = Math.max(0.1, hyp(-L - b.x, b.y)), nx = (-L - b.x) / gd, ny = -b.y / gd;
      if (o && o.team === 1) {
        const d = hyp(p.x - b.x, p.y - b.y);
        if (m.press[0] === p.i || d < 4 || (o.i === m.myMan && d < 14)) {
          const off = d > 2.4 ? 0.9 : 0.25;
          return { x: b.x + nx * off + o.vx * 0.2, y: b.y + ny * off + o.vy * 0.2, d, run: d > 2.4, stop: 0.12, hit: d < 1.3 };
        }
      } else if (!o && b.passTo >= NP / 2 && m.icpt[p.i] && m.icpt[b.passTo]) {
        const ic = m.icpt[p.i], r = m.icpt[b.passTo];
        if (ic.t < 3 && ic.t <= r.t - 0.15) return { x: ic.x, y: ic.y, d: hyp(ic.x - p.x, ic.y - p.y), run: true, stop: 0.1 };
        if (b.passTo === m.myMan) { const q = Math.max(0.1, hyp(-L - r.x, r.y)), x = r.x + ((-L - r.x) / q) * 1.1, y = r.y + (-r.y / q) * 1.1, d = hyp(x - p.x, y - p.y); return { x, y, d, run: d > 3 }; }
      }
    }
    return ['ushla', 'shakl', 'yop', 'bosim'].includes(z.kind) ? { x: z.x, y: z.y, d: hyp(z.x - p.x, z.y - p.y), run: false } : null;
  }

  function userMove(m, p, inp) {
    const b = m.b, mine = b.owner === p.i;
    let dx = inp.mx || 0, dy = inp.my || 0;
    const n = hyp(dx, dy);
    if (n > 1) { dx /= n; dy /= n; }
    p.shield = mine && !!inp.shield;
    p.run = !!inp.sprint && n > 0.2 && p.N > 1 && !p.shield;
    const au = inp.shield && !mine ? autoDef(m, p) : null;
    m.auto = !!au;
    if (au) {
      // yo'nalish ham bosilsa, faqat yaqin joyda yordam beradi
      const w = n < 0.2 ? 1 : au.d < 5 ? 0.6 : 0, run = p.run;
      goTo(p, au.x, au.y, false, au.stop);
      dx = dx * (1 - w) + p.dx * w; dy = dy * (1 - w) + p.dy * w;
      p.run = (run || (w === 1 && au.run && p.N > 20)) && hyp(dx, dy) > 0.2;
      // to'p oyoqdan uzilganini kutadi, lekin cho'zib yubormaydi
      m.autoT = au.hit ? (m.autoT || 0) + DT : 0;
      const o = b.owner >= 0 ? m.P[b.owner] : null;
      if (au.hit && o && p.tackT <= 0 && p.stun <= 0 && m.autoT > 0.3 && (hyp(o.x - b.x, o.y - b.y) > hyp(p.x - b.x, p.y - b.y) || m.autoT > 0.7)) { m.autoT = 0; tackle(m, p, true, true); }
    } else if (b.owner < 0 && b.passTo === p.i && m.icpt[p.i]) {
      const ic = m.icpt[p.i], w = n < 0.15 ? 1 : ASSIST[m.o.diff], run = p.run;
      const d = goTo(p, ic.x, ic.y, false, 0.1);
      dx = dx * (1 - w) + p.dx * w; dy = dy * (1 - w) + p.dy * w;
      p.run = run || (w > 0 && p.N > 12 && d > 0.6 && d / Math.max(0.1, ic.t) > 4.2);
    }
    p.dx = dx; p.dy = dy;

    const aim = () => {
      if (inp.aim) { const ax = inp.aim.x - p.x, ay = inp.aim.y - p.y, d = hyp(ax, ay); if (d > 0.6) return [ax / d, ay / d, d]; }
      if (n > 0.2) return [dx, dy, 14];
      return [p.fx, p.fy, 14];
    };
    const close = b.passTo === p.i && hyp(b.x - p.x, b.y - p.y) < 7;
    if (inp.shoot) { if (mine || hyp(b.x - p.x, b.y - p.y) < 11) m.charge = Math.min(1, m.charge + DT / 0.85); }
    else if (m.charge > 0) { m.buf = { k: 'zarba', t: m.t, pw: m.charge, aim: aim() }; m.charge = 0; }
    if (inp.pass) {
      if (mine || close) m.buf = { k: 'pas', t: m.t, aim: aim() };
      else request(m, false);
    }
    if (inp.through) {
      if (mine || close) m.buf = { k: 'yoriq', t: m.t, aim: aim() };
      else request(m, true);
    }
    if (inp.tackle && !mine && p.tackT <= 0) { if (!tackle(m, p, true)) p.tackT = Math.max(p.tackT, 0.4); }
    if (inp.scan && m.t - m.scanT > 2.6) { m.scanT = m.t; m.us.scans++; }

    if (m.buf && m.t - m.buf.t > 0.8) m.buf = null;
    if (m.buf && b.owner === p.i && p.stun <= 0) {
      const f = m.buf; m.buf = null;
      if (f.k === 'zarba') userShot(m, p, f);
      else userPass(m, p, f);
    }
  }

  function userShot(m, p, f) {
    const [ax, ay] = f.aim, need = L - p.x;
    const ty = ax > 0.05 ? p.y + (ay / ax) * need : NaN;
    if (Math.abs(ty) < 7) shoot(m, p, clamp(ty, -GW + 0.35, GW - 0.35), f.pw);
    else {
      const v = 15 + 12 * f.pw;
      kick(m, p, ax * v, ay * v, 1.5 + 3 * f.pw, 'zarba');
    }
  }

  // Nishon yo'nalishidagi sherik
  function pickMate(m, p, ax, ay, ad) {
    let best = null, bs = -9;
    for (const q of m.P) {
      if (q.team !== 0 || q === p) continue;
      const d = hyp(q.x - p.x, q.y - p.y) || 1, c = ((q.x - p.x) * ax + (q.y - p.y) * ay) / d;
      const sc = c * 2.4 - Math.abs(d - Math.min(ad, 34)) * 0.02 - (q.ln === 'dv' ? 0.25 : 0);
      if (c > 0.8 && sc > bs) { bs = sc; best = q; }
    }
    return best;
  }

  function userPass(m, p, f) {
    const [ax, ay, ad] = f.aim, thr = f.k === 'yoriq', best = pickMate(m, p, ax, ay, ad);
    if (!best) { passTo(m, p, clamp(p.x + ax * 12, -L + 1, L - 1), clamp(p.y + ay * 12, -W + 1, W - 1), -1, ''); return; }
    if (thr) {
      const h = thru(m, p, best, offLine(m, 0));
      if (h) { passTo(m, p, h.x, h.y, best.i, 'thru', h.air); best.dash = 1.6; best.dashX = h.x; best.dashY = h.y; return; }
    }
    const t = leadPoint(m, p, best), ln = lane(m, p.x, p.y, t.x, t.y, 0, laneV(t.d));
    // yer bo'ylab yo'l yopiq bo'lsa, uzoq pas va krossni o'zi havodan uzatadi
    if (t.d > 15 && ln < 0.4) { const a = leadPoint(m, p, best, true); passTo(m, p, a.x, a.y, best.i, 'loft'); return; }
    if (thr) { t.x = clamp(best.x + best.vx * 0.5 + 6, -L + 1.2, L - 2); t.y = clamp(best.y + best.vy * 0.6, -W + 1.2, W - 1.2); }
    passTo(m, p, t.x, t.y, best.i, '');
  }

  function request(m, through) {
    const b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null;
    if (m.t - (m.reqT || -9) < 0.8) return;
    m.reqT = m.t;
    const u = m.P[m.u];
    say(m, u, through ? 'Orqaga!' : 'Menga!');
    if (!o || o.team !== 0 || o.i === m.u) { if (m.ctrl === 1) m.ev.push({ k: 'raqibda' }); return; }
    m.us.req++;
    // ketma-ket so'rayversa sheriklar e'tibor bermay qo'yadi: kuch ~14 soniyada tiklanadi
    const w = clamp(m.reqW === undefined ? 1 : m.reqW + (m.t - m.reqWT) / 14, 0, 1);
    m.reqW = Math.max(0, w - 0.55); m.reqWT = m.t;
    m.req = { t: m.t, through, ans: false, w: 0.25 + 0.75 * w };
    if (!b.held) o.think = Math.min(o.think, 0.05); else if (m.t - o.got > 0.4) o.think = 0;
  }

  // Sinov uchun: o'yinchi o'rnida bot
  function botInput(m) {
    const p = m.P[m.u], z = m.zone, inp = { mx: 0, my: 0 };
    if (m.o.bot === 'tur') return inp;
    if (m.o.bot !== 'zona' && m.o.bot !== 'jim') return noviceInput(m, p, inp);
    const dx = z.x - p.x, dy = z.y - p.y, d = hyp(dx, dy);
    if (d > 0.6) { inp.mx = dx / d; inp.my = dy / d; inp.sprint = (d > 7 || z.kind === 'yoriq') && p.N > 25; }
    if (m.o.bot === 'zona' && m.ctrl === 0 && m.b.owner >= 0 && m.b.owner !== m.u && m.t - (m.reqT || -9) > 3 && isOpen(m)) inp.pass = true;
    if (z.kind === 'bosim' && hyp(m.b.x - p.x, m.b.y - p.y) < 1.3 && p.tackT <= 0 && m.rnd() < 0.05) inp.tackle = true;
    return inp;
  }

  // Yangi o'yinchi. 'yangi' zonaga kech boradi, to'p so'ramaydi; 'sorovchi' ochiq bo'lsa ~1 soniyada so'raydi;
  // 'adashgan' ko'rsatmalarga qaramaydi; 'tasodif' shunday yuradi, lekin tasodifiy paytda so'raydi
  function noviceInput(m, p, inp) {
    const s = m.botS || (m.botS = { t: 0, x: p.x, y: p.y, idle: false, open: 0, hold: 0 }), b = m.b;
    if ((s.t -= DT) <= 0) { s.t = 0.9 + m.rnd() * 0.9; s.x = m.zone.x; s.y = m.zone.y; s.idle = m.rnd() < 0.3; }
    if (b.owner === p.i) {
      s.hold += DT;
      inp.mx = 1; inp.my = Math.abs(p.y) > 8 && p.x > 18 ? -Math.sign(p.y) * 0.7 : 0; inp.sprint = p.N > 40;
      if (p.x > L - 19 && Math.abs(p.y) < 16) { inp.aim = { x: L, y: (m.rnd() - 0.5) * 6 }; inp.shoot = s.hold % 1 < 0.5; }
      else if (s.hold > 1.8) {
        const q = m.P.filter((r) => r.team === 0 && r !== p && r.ln !== 'dv').sort((a, c) => hyp(a.x - p.x, a.y - p.y) - hyp(c.x - p.x, c.y - p.y))[0];
        inp.aim = { x: q.x, y: q.y }; inp.pass = true; s.hold = 0;
      }
      return inp;
    }
    s.hold = 0;
    if (m.o.bot === 'adashgan' || m.o.bot === 'tasodif') {
      if (m.o.bot === 'tasodif' && b.owner >= 0 && m.P[b.owner].team === 0 && m.t - (m.reqT || 0) > 4 && m.rnd() < DT / 5) inp.pass = true;
      if ((s.go = (s.go || 0) - DT) <= 0) { s.go = 0.8 + m.rnd() * 2; const r = m.rnd(); s.a = r < 0.2 ? null : r < 0.45 ? 0 : r < 0.6 ? Math.PI : Math.floor(m.rnd() * 8) * Math.PI / 4; s.run = m.rnd() < 0.3; if (p.x > L - 12) s.a = Math.PI; }
      if (s.a !== null) { inp.mx = Math.cos(s.a); inp.my = Math.sin(s.a); inp.sprint = s.run; }
      return inp;
    }
    const dx = s.x - p.x, dy = s.y - p.y, d = hyp(dx, dy);
    if (d > 1.8 && !s.idle) { const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4); inp.mx = Math.cos(a); inp.my = Math.sin(a); inp.sprint = d > 9 && p.N > 40; }
    if (m.o.bot === 'sorovchi') {
      const o = b.owner >= 0 ? m.P[b.owner] : null;
      s.open = o && o.team === 0 && isOpen(m) ? s.open + DT : 0;
      if (s.open > 0.7 && m.t - (m.reqT || -9) > 2.5) inp.pass = true;
    }
    return inp;
  }

  /* ---------- Asosiy qadam ---------- */

  function step(m, inp) {
    const dt = DT, b = m.b;
    for (const p of m.P) { p.px = p.x; p.py = p.y; }
    b.px = b.x; b.py = b.y; b.pz = b.z;
    if (m.phase === 'half' || m.phase === 'end') return;
    m.t += dt;

    if (m.phase === 'goal') {
      m.phaseT -= dt;
      for (const p of m.P) { p.dx = p.dy = 0; integrate(m, p, dt); }
      ballPhys(b, dt);
      if (Math.abs(b.x) > L + 1.7) { b.x = Math.sign(b.x) * (L + 1.7); b.vx *= -0.1; b.vy *= 0.3; }
      if (Math.abs(b.y) > GW - 0.15) { b.y = Math.sign(b.y) * (GW - 0.15); b.vy *= -0.3; }
      if (m.phaseT <= 0) kickoff(m, m.koTeam);
      return;
    }

    m.clock += dt;
    if (m.clock >= m.o.half * m.half && !(m.shot && m.t - m.shot.t < 1.4)) {
      halfRating(m);
      m.phase = m.half === 1 ? 'half' : 'end';
      m.ev.push({ k: m.phase });
      if (m.o.auto && m.phase === 'half') resume(m);
      return;
    }

    if ((m.brainT -= dt) <= 0) { teamBrain(m); m.brainT = b.owner < 0 ? 0.1 : 0.2; }

    if (m.u >= 0) {
      const q = m.P[m.u], T = m.trailU || (m.trailU = []);
      T.push({ x: q.x, y: q.y }); if (T.length > LAG[m.o.diff] / DT) T.shift();
    }
    const user = m.u >= 0 && m.o.bot !== 'ai', S = m.set;
    for (const p of m.P) {
      p.stun = Math.max(0, p.stun - dt); p.noT = Math.max(0, p.noT - dt); p.tackT = Math.max(0, p.tackT - dt);
      p.shield = p.i === m.u ? p.shield : false;
      if (user && p.i === m.u) {
        if ((m.o.bot === 'zona' || m.o.bot === 'jim') && b.owner === p.i) aiMove(m, p, dt);
        else {
          const q = m.o.bot ? botInput(m) : inp || {};
          // o'lchov: bot himoyada F ni bosadimi, Probelni ushlab turadimi, yoki yo'nalish bilan birgami
          if (m.o.def && m.ctrl === 1) {
            if (m.o.def === 'F') q.tackle = m.press[0] === p.i && hyp(b.x - p.x, b.y - p.y) < 1.6 && m.rnd() < dt / 0.45;
            else { q.shield = true; if (m.o.def === 'P') q.mx = q.my = 0; }
          }
          userMove(m, p, q);
        }
      } else aiMove(m, p, dt);
      integrate(m, p, dt);
      // standart holatda raqib to'pdan uzoqroq turadi
      if (S && p.team !== S.team && p.ln !== 'dv') {
        const d = hyp(p.x - S.x, p.y - S.y), r = S.kind === 'aut' ? 3 : 7;
        if (d < r && d > 0.01) { const k = Math.min(r - d, 6 * dt) / d; p.x += (p.x - S.x) * k; p.y += (p.y - S.y) * k; }
      }
    }
    for (let i = 0; i < NP; i++) for (let j = i + 1; j < NP; j++) {
      const p = m.P[i], q = m.P[j], dx = q.x - p.x, dy = q.y - p.y;
      if (dx > 0.72 || dx < -0.72 || dy > 0.72 || dy < -0.72) continue;
      const d = hyp(dx, dy);
      if (d < 0.72 && d > 1e-4) { const k = (0.72 - d) / 2 / d; p.x -= dx * k; p.y -= dy * k; q.x += dx * k; q.y += dy * k; }
    }
    if (m.phase === 'set') {
      m.phaseT -= dt;
      const el = SETT[S.kind] - m.phaseT;
      if (el < 0.6) { ballPhys(b, dt); b.x = clamp(b.x, -L - 3, L + 3); b.y = clamp(b.y, -W - 3, W + 3); }
      else { const k = Math.min(1, dt * 9); b.x += (S.x - b.x) * k; b.y += (S.y - b.y) * k; b.z = 0; b.vx = b.vy = b.vz = 0; }
      const by = m.P[S.by], d = hyp(by.x - S.x, by.y - S.y);
      if (m.phaseT <= 0 && (d < 1.6 || m.phaseT < -1.8)) takeSet(m);
    } else {
      ballStep(m, dt);
      if (S && !m.setKick && m.phase === 'play') m.set = null; // to'p o'yinga kiritildi
    }
    stats(m, dt);
  }

  function integrate(m, p, dt) {
    const mine = m.b.owner === p.i;
    if (p.stun > 0) { p.dx *= 0.15; p.dy *= 0.15; p.run = false; }
    let v = p.run ? SPRINT : JOG;
    v *= 0.9 + (0.1 * p.Z) / 100;
    if (mine) v *= p.shield ? 0.55 : 0.9;
    if (p.team === 1) v *= [0.94, 1, 1.03][m.o.diff];
    if (p.dive) v = 6.4;
    const ax = p.dx * v - p.vx, ay = p.dy * v - p.vy, al = hyp(ax, ay), mx = (mine ? 17 : 21) * dt;
    const k = al > mx ? mx / al : 1;
    p.vx += ax * k; p.vy += ay * k;
    p.x = clamp(p.x + p.vx * dt, -L - 1.5, L + 1.5); p.y = clamp(p.y + p.vy * dt, -W - 1.5, W + 1.5);
    const sp = hyp(p.vx, p.vy);
    let hx = p.fx, hy = p.fy;
    if (sp > 0.8) { hx = p.vx / sp; hy = p.vy / sp; }
    else { const d = hyp(m.b.x - p.x, m.b.y - p.y); if (d > 0.7) { hx = (m.b.x - p.x) / d; hy = (m.b.y - p.y) / d; } }
    const r = Math.min(1, dt * 12);
    p.fx += (hx - p.fx) * r; p.fy += (hy - p.fy) * r;
    const fl = hyp(p.fx, p.fy) || 1; p.fx /= fl; p.fy /= fl;
    const T = m.o.half * 2;
    if (p.run && sp > 4.5) { p.N = Math.max(0, p.N - 9 * dt); p.Z = Math.max(5, p.Z - 0.12 * dt * (720 / T)); }
    else p.N = Math.min(100, p.N + ((8 * p.Z) / 100) * dt);
    p.Z = Math.max(5, p.Z - (20 * dt) / T);
  }

  function ballStep(m, dt) {
    const b = m.b, ox = b.x, oy = b.y;
    if (b.owner >= 0) {
      const p = m.P[b.owner];
      if (b.held) { b.x = p.x + p.fx * 0.4; b.y = p.y + p.fy * 0.4; b.z = 1; b.vx = b.vy = b.vz = 0; return; }
      if (m.setKick) { b.vx = b.vy = b.vz = 0; return; }
      const d = hyp(b.x - p.x, b.y - p.y);
      if (d > 2.1) { b.owner = -1; b.kicker = -1; b.kickT = m.t; b.rolled = {}; m.brainT = 0; }
      else {
        p.touchT -= dt;
        const moving = hyp(p.dx, p.dy) > 0.15;
        let dx = moving ? p.dx : p.fx, dy = moving ? p.dy : p.fy;
        const dl = hyp(dx, dy) || 1; dx /= dl; dy /= dl;
        const turn = moving && b.vx * dx + b.vy * dy < 0.35 * hyp(b.vx, b.vy);
        if (d >= 1.35) { const c = p.i === m.u ? 5 : 4; b.vx = p.vx * 0.6 + (p.x - b.x) * c; b.vy = p.vy * 0.6 + (p.y - b.y) * c; }
        if (d < 1.35 && (p.touchT <= 0 || (turn && p.touchT < 0.14))) {
          const sp = hyp(p.vx, p.vy), T = p.run ? 0.32 : 0.2;
          let lead = p.shield ? 0.42 : 0.42 + 0.1 * sp;
          if (p.shield) {
            const o = nearestOpp(m, p.x, p.y, p.team, true);
            if (o.d < 3) { dx = (p.x - o.p.x) / o.d; dy = (p.y - o.p.y) / o.d; }
          }
          const tx = p.x + p.vx * T + dx * lead, ty = clamp(p.y + p.vy * T + dy * lead, -W + 0.2, W - 0.2);
          b.vx = (tx - b.x) / T; b.vy = (ty - b.y) / T;
          const bs = hyp(b.vx, b.vy); if (bs > 11.5) { b.vx *= 11.5 / bs; b.vy *= 11.5 / bs; }
          p.touchT = T;
          if (sp > 2) m.ev.push({ k: 'touch', i: p.i });
        }
      }
    }
    ballPhys(b, dt);

    if (Math.abs(b.x) > L) {
      const k = clamp((L - Math.abs(ox)) / Math.max(1e-6, Math.abs(b.x) - Math.abs(ox)), 0, 1), cy = oy + (b.y - oy) * k;
      if (b.z < GH + 0.08 && Math.abs(Math.abs(cy) - GW) < 0.12) { // ustun
        b.x = Math.sign(b.x) * (L - 0.05); b.vx *= -0.55; b.vy += (m.rnd() - 0.5) * 4; b.kicker = -1; m.brainT = 0; m.ev.push({ k: 'wall', v: 12 });
      } else if (Math.abs(cy) < GW && b.z < GH) { goal(m, b.x > 0 ? 0 : 1); return; }
      else { out(m, b.x, cy); return; }
    } else if (Math.abs(b.y) > W) { out(m, b.x, b.y); return; }
    if (b.owner >= 0) return;
    if (save(m)) return;

    // havodagi to'p: bosh bilan
    if (b.z > 1.3 && b.z < 2.35 && b.vz < 0 && b.kind === 'pas' && m.t - b.kickT > 0.4) {
      let hp = null, hd = 1.05;
      for (const p of m.P) {
        if (p.noT > 0 || p.stun > 0 || p.ln === 'dv' || b.offs.includes(p.i) || b.rolled['h' + p.i]) continue;
        const d = hyp(p.x - b.x, p.y - b.y);
        if (d >= hd) continue;
        const foe = b.kicker >= 0 && m.P[b.kicker].team !== p.team, inBox = L - p.s * p.x < 13 && Math.abs(p.y) < 11;
        if (p.i === m.u ? !(m.charge > 0 || (m.buf && m.buf.k === 'zarba')) : !(foe ? L + p.s * p.x < 20 : inBox)) continue;
        b.rolled['h' + p.i] = 1;
        if (m.rnd() > (p.i === m.u ? 0.9 : foe ? 0.55 : 0.6)) continue;
        hd = d; hp = p;
      }
      if (hp) { if (hp.i === m.u) { m.buf = null; m.charge = 0; } header(m, hp); return; }
    }
    // bo'sh to'pni olish
    let best = null, bd = 9;
    for (const p of m.P) {
      if (p.noT > 0 || p.stun > 0 || b.z > 1.3) continue;
      const d = hyp(p.x - b.x, p.y - b.y);
      const foe0 = b.kicker >= 0 && b.kind === 'pas' && m.P[b.kicker].team !== p.team;
      // tez ketayotgan pasni raqib faqat deyarli oyog'iga kelsa to'xtatadi
      const rc = foe0 && p.ln !== 'dv' ? clamp(1 - hyp(b.vx, b.vy) * 0.03, 0.45, REACH) : REACH;
      if (d < (p.ln === 'dv' ? 1.1 : p.i === m.u && b.passTo === m.u ? UREACH[m.o.diff] : rc) && d < bd) {
        if (b.offs.includes(p.i) && b.passTo !== p.i) continue; // ofsayddagi sherik to'pga tegmaydi
        if (foe0 && m.t - b.kickT < 0.09) continue; // yonma-yon turgan raqib oyoqdan chiqqan pasni ushlay olmaydi
        if (b.kicker >= 0 && p.i !== b.passTo) {
          const bv = hyp(b.vx, b.vy), foe = m.P[b.kicker].team !== p.team;
          if (bv > 3) {
            if (b.rolled[p.i]) continue;
            const pr = foe ? clamp(1.05 - bv / 24, 0.18, 0.9) : b.kind === 'zarba' ? 0 : clamp(1.1 - bv / 14, 0.1, 0.9);
            if (m.rnd() > pr) {
              b.rolled[p.i] = 1;
              // oyoqqa tegib yo'nalishi o'zgardi
              if (foe && b.kind === 'pas' && m.rnd() < 0.3) { const a = Math.atan2(b.vy, b.vx) + (m.rnd() - 0.5) * 2, v = bv * (0.45 + m.rnd() * 0.3); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.last = p.i; b.kicker = -1; b.passTo = -1; b.kind = ''; b.offs = []; b.kickT = m.t; m.brainT = 0; return; }
              continue;
            }
          }
        }
        bd = d; best = p;
      }
    }
    if (!best) return;
    const rv = hyp(b.vx - best.vx, b.vy - best.vy);
    const mineP = best.i === m.u && b.passTo === m.u, rv0 = mineP ? hyp(b.vx, b.vy) : rv;
    if (!(mineP && m.o.diff === 0) && (rv0 > 21 || m.rnd() > 0.99 - Math.max(0, rv0 - 11) * 0.025)) {
      const a = Math.atan2(b.vy, b.vx) + (m.rnd() - 0.5) * 2.4, v = hyp(b.vx, b.vy) * 0.35;
      b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.vz = 0; b.last = best.i; b.kicker = -1; b.passTo = -1; b.rolled = {}; b.kickT = m.t; b.offs = [];
      best.noT = 0.25; m.brainT = 0;
      m.ev.push({ k: 'touch', i: best.i });
      return;
    }
    own(m, best);
  }

  function save(m) {
    const b = m.b;
    if (b.kicker < 0) return false;
    const g = m.P[m.P[b.kicker].team ? 0 : 11];
    if (b.rolled.gk || m.P[b.kicker] === g) return false;
    const toGoal = -g.s * b.vx;
    if (toGoal < 5 || Math.abs(b.x - g.x) > 0.6) return false;
    const off = Math.abs(b.y - g.y), reach = g.dive ? 2.05 : 1.1;
    b.rolled.gk = 1;
    if (off > reach || b.z > 2.5) return false;
    const v = hyp(b.vx, b.vy);
    const pr = 0.97 - (off / reach) * 0.42 - Math.max(0, v - 17) * 0.02 - Math.max(0, b.z - 1.7) * 0.35;
    if (b.kind === 'zarba') { m.st.onT[m.P[b.kicker].team]++; b.rolled.on = 1; }
    if (m.rnd() > pr) return false;
    m.st.saves[g.team]++;
    m.ev.push({ k: 'save', team: g.team });
    settleShot(m, false);
    if (v < 19 && m.rnd() < 0.62) { b.offs = []; own(m, g); return true; }
    const side = Math.sign(b.y - g.y) || 1, wide_ = m.rnd() < 0.45;
    b.vx = (wide_ ? -g.s * 3 : g.s * (2.5 + m.rnd() * 4)); b.vy = side * (4 + m.rnd() * 5); b.vz = 1.5; b.last = g.i; b.kicker = -1; b.kickT = m.t; b.passTo = -1; b.kind = ''; b.rolled = {}; b.offs = [];
    g.noT = 0.4; m.brainT = 0;
    return true;
  }

  function settleShot(m, scored) {
    const s = m.shot;
    if (!s) return;
    m.shot = null;
    if (m.u < 0) return;
    if (s.by === m.u && !scored && s.xg > 0.34) rate(m, -0.3, 'Katta imkoniyat boy berildi');
  }

  function goal(m, team) {
    const s = m.shot && m.shot.team === team ? m.shot : null;
    m.score[team]++;
    if (s && !m.b.rolled.on) m.st.onT[team]++;
    if (m.u >= 0) {
      if (s && s.by === m.u) { m.us.goals++; rate(m, 1, 'Gol'); }
      else if (s && s.assist === m.u) { m.us.assists++; rate(m, 0.7, 'Golli pas'); }
    }
    settleShot(m, true);
    m.ev.push({ k: 'goal', team, by: s ? s.by : -1, assist: s ? s.assist : -1 });
    m.phase = 'goal'; m.phaseT = 2.6; m.koTeam = 1 - team; m.b.owner = -1; m.run = null;
  }

  function stats(m, dt) {
    const b = m.b;
    if (m.phase === 'play') { m.st.live += dt; m.st.poss[m.ctrl] += dt; }
    if (m.shot && m.t - m.shot.t > 1.8) settleShot(m, false);
    if (m.req && m.t - m.req.t > 7) m.req = null;
    if (m.u < 0) return;
    const p = m.P[m.u], us = m.us;
    if (p.run) us.sprint += dt;
    m.yopT = m.zone.kind === 'yop' && hyp(p.x - m.zone.x, p.y - m.zone.y) < 3 ? (m.yopT || 0) + dt : 0;
    // himoya orqasiga yugurish bajarildimi
    if (m.run && !m.run.done && p.vx > 4 && (p.x > m.run.line + 0.5 || hyp(p.x - m.run.x, p.y - m.run.y) < 4)) {
      m.run.done = true; us.runs++; task(m, 'yugur', 1); rate(m, 0.05, 'Himoya orqasiga yugurdingiz', 'run', 1);
    }
    if (m.run && p.vx > 3.6 && b.owner === m.run.from && !m.run.seen) { m.run.seen = true; m.P[b.owner].think = Math.min(m.P[b.owner].think, 0.12); }
    if (b.owner === m.u) {
      us.onBall += dt;
      if (p.px < 28 && p.x >= 28) rate(m, 0.1, 'Xavfli zonaga olib kirdingiz', 'zone', 12);
    } else {
      us.off += dt; us.zoneHalf[0] += dt;
      if (hyp(p.vx, p.vy) < 0.6) us.idle += dt;
      if (hyp(p.x - m.zone.x, p.y - m.zone.y) < 5) { us.inZone += dt; us.zoneHalf[1] += dt; }
    }
  }

  function halfRating(m) {
    if (m.u < 0) return;
    const z = m.us.zoneHalf, q = z[0] > 1 ? z[1] / z[0] : 0;
    m.us.zoneHalf = [0, 0];
    if (q >= 0.45) rate(m, q >= 0.6 ? 0.2 : 0.1, 'Joy intizomi');
    else if (q < 0.25) rate(m, q < 0.12 ? -0.3 : -0.15, "Joyingizni tashlab yurdingiz");
    if (m.half === 2 && m.task.id === 'zona') {
      m.task.done = Math.round((100 * m.us.inZone) / Math.max(1, m.us.off));
      if (m.task.done >= m.task.need) { m.task.ok = true; rate(m, 0.3, "Murabbiy topshirig'i bajarildi"); }
    }
  }

  function resume(m) {
    if (m.phase !== 'half') return;
    m.half = 2;
    for (const p of m.P) { p.N = 100; p.Z = Math.min(100, p.Z + 4); }
    kickoff(m, 1);
  }

  return { L, W, GW, GH, DT, BOX, BOXW, REQT, laneV, offLine, isOff, laneToUser, isOpen, thru, createMatch, step, resume, nearestOpp, lane, pickMate, clamp, hyp };
});
