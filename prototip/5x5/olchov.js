/* Oynasiz o'lchov: AI o'ziga qarshi o'ynaydi, statistika chiqadi.
   Ishga tushirish: node olchov.js [matchlar soni] [nom bo'yicha tanlash, masalan qanot] [tabiiy] */
'use strict';
const S = require('./sim.js');
const N = +process.argv[2] || 200, ONLY = process.argv[3] || '', TAB = process.argv[4] === 'tabiiy';

function run(name, opt, n) {
  if (!name.includes(ONLY)) return;
  const a = { g0: 0, g1: 0, sh: 0, on: 0, ps: 0, ok: 0, w: 0, d: 0, xg: 0, tk: 0, touch: 0, gap: 0, gaps: 0, on_: 0, req: 0, rok: 0, rat: 0, zone: 0, sp: 0, stuck: 0, bad: 0, ug: 0, N0: 0, Z: 0, first: 0 };
  let maxGap = 0;
  for (let k = 0; k < n; k++) {
    const m = S.createMatch(Object.assign({ seed: 1000 + k * 7, auto: true, tabiiy: TAB }, opt));
    let lx = 0, ly = 0, lt = 0, guard = 0, prev = 0;
    while (m.phase !== 'end' && guard++ < 60000) {
      S.step(m, null);
      m.ev.length = 0;
      if (!(Math.abs(m.b.x) < 30 && Math.abs(m.b.y) < 20)) { a.bad++; break; }
      if (S.hyp(m.b.x - lx, m.b.y - ly) > 2) { lx = m.b.x; ly = m.b.y; lt = m.t; }
      else if (m.t - lt > 8) { a.stuck++; lt = m.t; }
    }
    if (m.phase !== 'end') a.bad++;
    a.g0 += m.score[0]; a.g1 += m.score[1]; a.sh += m.st.shots[0] + m.st.shots[1]; a.on += m.st.onT[0] + m.st.onT[1];
    a.ps += m.st.pass[0] + m.st.pass[1]; a.ok += m.st.passOk[0] + m.st.passOk[1]; a.xg += m.st.xg[0] + m.st.xg[1]; a.tk += m.st.tackles[0] + m.st.tackles[1];
    a.w += m.score[0] > m.score[1]; a.d += m.score[0] === m.score[1];
    if (m.u >= 0) {
      const u = m.us;
      a.touch += u.touches; a.on_ += u.onBall / (u.onBall + u.off); a.req += u.req; a.rok += u.reqOk; a.rat += u.rating; a.ug += u.goals;
      a.zone += u.inZone / Math.max(1, u.off); a.sp += u.sprint; a.Z += m.P[m.u].Z;
      for (const t of u.touchTimes) { maxGap = Math.max(maxGap, t - prev); a.gap += t - prev; a.gaps++; prev = t; }
    }
  }
  const f = (v, d = 1) => (v / n).toFixed(d);
  let s = `${name.padEnd(26)} gol ${f(a.g0, 2)}:${f(a.g1, 2)}  zarba ${f(a.sh)} (nishonga ${f(a.on)})  pas ${f(a.ps, 0)} aniq ${((100 * a.ok) / a.ps).toFixed(0)}%  tortib olish ${f(a.tk)}  g'alaba ${((100 * a.w) / n).toFixed(0)}% durang ${((100 * a.d) / n).toFixed(0)}%`;
  if (a.gaps) s += `\n${''.padEnd(26)} teginish ${f(a.touch)}, oralig'i ${(a.gap / a.gaps).toFixed(1)} s (eng uzuni ${maxGap.toFixed(0)}), to'p bilan ${((100 * a.on_) / n).toFixed(0)}%, so'rov ${f(a.req)} javob ${f(a.rok)}, gol ${f(a.ug, 2)}, reyting ${f(a.rat, 2)}, zonada ${((100 * a.zone) / n).toFixed(0)}%, sprint ${f(a.sp, 0)} s, zaxira oxirida ${f(a.Z, 0)}`;
  if (a.stuck || a.bad) s += `\n${''.padEnd(26)} !!! to'p qotib qoldi ${a.stuck}, buzilgan match ${a.bad}`;
  console.log(s);
}

const t0 = Date.now();
run('AI - AI', { user: false }, N);
const half = Math.ceil(N / 2);
for (const role of ['qanot', 'hujumchi']) {
  for (const rel of [0, 50, 100]) run(`${role}, munosabat ${rel}`, { role, rel, bot: 'zona' }, half);
  run(`${role}, qahramon 1,0`, { role, hero: 1, bot: 'zona' }, half);
  run(`${role}, joyida turadi`, { role, bot: 'tur' }, half);
}
for (const diff of [0, 2]) run(`qanot, qiyinlik ${diff}`, { diff, bot: 'zona' }, half);
console.log(`Vaqt: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
