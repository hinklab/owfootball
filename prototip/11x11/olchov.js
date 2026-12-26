/* Oynasiz o'lchov: node olchov.js <bot|ai> [matchlar] [rol] [qiyinlik] [yarim soniya] [sim.js yo'li]. Botlarni alohida jarayonlarda parallel yuriting */
'use strict';
const S = require(process.argv[7] ? require('path').resolve(process.argv[7]) : './sim.js');
const [bot, def] = (process.argv[2] || 'ai').split('+'), N = +process.argv[3] || 30, role = process.argv[4] || 'qanot', diff = +(process.argv[5] || 0), half = +process.argv[6] || 180;
const T = half * 2, q = (a, k) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))];
const a = { g0: 0, g1: 0, sh: 0, on: 0, ps: 0, ok: 0, w: 0, d: 0, xg: 0, tk: 0, off: 0, live: 0, loft: 0, loftOk: 0, thru: 0, thruOk: 0, heads: 0, turn: 0, stuck: 0, bad: 0, touch: 0, req: 0, rok: 0, pin: 0, pgot: 0, ug: 0, zone: 0, uoff: 0, runs: 0, cues: 0, rat: 0, idle: 0, gr: 0, grf: 0, tot: 0, mg: 0, mt: 0, sp: 0, try_: 0, win: 0, loss: 0 }, sets = {}, gap = [], mx = [], first = [], tch = new Array(11).fill(0), kinds = {};
const t0 = Date.now();
for (let k = 0; k < N; k++) {
  const m = S.createMatch({ seed: 700 + k * 13, auto: true, user: bot !== 'ai', bot: bot === 'ai' ? null : bot, role, diff, half, def });
  let lx = 0, ly = 0, lt = 0, n = 0;
  while (m.phase !== 'end' && n++ < 90000) {
    S.step(m, null);
    for (const e of m.ev) { if (e.k === 'turn') a.turn++; if (e.k === 'tackle' && e.i === m.u) a.try_++; }
    m.ev.length = 0;
    if (!(Math.abs(m.b.x) < 60 && Math.abs(m.b.y) < 42)) { a.bad++; break; }
    if (S.hyp(m.b.x - lx, m.b.y - ly) > 2) { lx = m.b.x; ly = m.b.y; lt = m.t; } else if (m.t - lt > 8) { a.stuck++; lt = m.t; }
    if (m.u >= 0 && n % 5 === 0 && m.phase === 'play') {
      kinds[m.zone.kind] = (kinds[m.zone.kind] || 0) + 1;
      const o = m.b.owner >= 0 ? m.P[m.b.owner] : null, u = m.P[m.u];
      if (o && o.team === 0 && o !== u) { a.tot++; if (S.isOpen(m)) { a.gr++; if (u.x > o.x - 2) a.grf++; } for (const r of m.P) if (r.team === 0 && r !== u && r !== o && r.ln === 'o') { a.mt++; const d = S.hyp(r.x - o.x, r.y - o.y); if (d < 40 && !S.isOff(m, r) && S.lane(m, o.x, o.y, r.x, r.y, 0, S.laneV(d), true) > 0.65) a.mg++; } }
    }
  }
  const s = m.st;
  a.g0 += m.score[0]; a.g1 += m.score[1]; a.w += m.score[0] > m.score[1]; a.d += m.score[0] === m.score[1];
  a.sh += s.shots[0] + s.shots[1]; a.on += s.onT[0] + s.onT[1]; a.ps += s.pass[0] + s.pass[1]; a.ok += s.passOk[0] + s.passOk[1]; a.xg += s.xg[0] + s.xg[1]; a.tk += s.tackles[0] + s.tackles[1];
  a.off += s.off[0] + s.off[1]; a.live += s.live; for (const f of ['loft', 'loftOk', 'thru', 'thruOk', 'heads']) a[f] += s[f];
  for (const f in s.sets) sets[f] = (sets[f] || 0) + s.sets[f];
  s.touch.forEach((v, i) => { tch[i % 11] += v; });
  if (m.u >= 0) {
    const u = m.us, g = [0, ...u.touchTimes, m.clock]; let big = 0;
    for (let i = 1; i < g.length; i++) { gap.push(g[i] - g[i - 1]); big = Math.max(big, g[i] - g[i - 1]); }
    mx.push(big); first.push(u.touchTimes[0] || T);
    a.touch += u.touches; a.req += u.req; a.rok += u.reqOk; a.pin += u.passIn; a.pgot += u.passGot; a.ug += u.goals; a.zone += u.inZone / u.off; a.uoff += u.offside; a.runs += u.runs; a.cues += u.cues; a.rat += u.rating; a.idle += u.idle / u.off; a.sp += u.sprint; a.win += u.wins; a.loss += u.losses;
  }
}
const f = (v, d = 1) => (v / N).toFixed(d), pc = (x, y) => ((100 * x) / Math.max(1, y)).toFixed(0) + '%';
let out = `${(bot + (def ? '+' + def : '')).padEnd(11)} ${bot === 'ai' ? '' : role + ' ' + ['oson', "o'rta", 'qiyin'][diff]}  gol ${f(a.g0, 2)}:${f(a.g1, 2)} g'al ${pc(a.w, N)} dur ${pc(a.d, N)} | zarba ${f(a.sh)} nish ${f(a.on)} xg ${f(a.xg, 2)} | pas ${f(a.ps, 0)} aniq ${pc(a.ok, a.ps)} havo ${f(a.loft)}/${pc(a.loftOk, a.loft)} yoriq ${f(a.thru)}/${pc(a.thruOk, a.thru)} bosh ${f(a.heads)} | almashish ${f(a.turn)} olish ${f(a.tk)} ofsayd ${f(a.off)} jonli ${pc(a.live / N, T)} ${JSON.stringify(Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, +f(v)])))}`;
if (bot === 'ai') out += `\n   teginish (rol): ${tch.map((v) => (v / N / 2).toFixed(1)).join(' ')}`;
else out += `\n   teginish ${f(a.touch)} har ${((T * N) / Math.max(1, a.touch)).toFixed(0)} s | birinchi ${q(first, 0.5).toFixed(0)} s (yomon 10% ${q(first, 0.9).toFixed(0)}) | eng uzun kutish ${q(mx, 0.5).toFixed(0)} s (yomon 10% ${q(mx, 0.9).toFixed(0)}) | so'rov ${f(a.req)}/${f(a.rok)} | pas ${f(a.pin)} yetdi ${pc(a.pgot, a.pin)} | gol ${f(a.ug, 2)} rey ${f(a.rat, 1)} | zona ${pc(a.zone, N)} yashil ${pc(a.gr, a.tot)}, oldinga ${pc(a.grf, a.tot)} (AI old ${pc(a.mg, a.mt)}) | signal ${f(a.cues)} yugurdi ${f(a.runs)} ofsayd ${f(a.uoff)} | urinish ${f(a.try_)} qaytardi ${f(a.win)} yo'qotdi ${f(a.loss)} | qotgan ${pc(a.idle, N)} sprint ${f(a.sp, 0)} s\n   vazifa ${Object.entries(kinds).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + pc(v, Object.values(kinds).reduce((x, y) => x + y))).join(', ')}`;
if (a.stuck || a.bad) out += `\n   !!! qotdi ${a.stuck}, buzuq ${a.bad}`;
console.log(out + `  [${((Date.now() - t0) / 1000).toFixed(0)} s]`);
