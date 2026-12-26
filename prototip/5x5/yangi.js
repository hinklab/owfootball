/* Yangi o'yinchi o'lchovi: to'p qanchalik tez va qanchalik tez-tez keladi.
   node yangi.js [matchlar] [bot nomi] [boshqa sim.js yo'li] [rol] [qiyinlik]. Bot va rollarni alohida jarayonlarda parallel yuriting */
'use strict';
const S = require(require('path').resolve(process.argv[4] || __dirname + '/sim.js'));
const N = +process.argv[2] || 60;
const q = (a, k) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))];
for (const bot of process.argv[3] ? [process.argv[3]] : ['adashgan', 'yangi', 'sorovchi', 'zona']) for (const role of process.argv[5] ? [process.argv[5]] : ['qanot', 'hujumchi']) {
  let touch = 0, zone = 0, w = 0, g0 = 0, g1 = 0, req = 0, ok = 0, dry40 = 0, bad = 0, pin = 0, pgot = 0, ug = 0; const first = [], gap = [], mx = [];
  for (let k = 0; k < N; k++) {
    const m = S.createMatch({ seed: 500 + k * 13, auto: true, role, bot, diff: +process.argv[6] || 0 });
    let n = 0; while (m.phase !== 'end' && n++ < 60000) { S.step(m, null); m.ev.length = 0; }
    if (m.phase !== 'end') bad++;
    const u = m.us, a = [0, ...u.touchTimes, m.t]; let big = 0;
    for (let i = 1; i < a.length; i++) { gap.push(a[i] - a[i - 1]); big = Math.max(big, a[i] - a[i - 1]); }
    first.push(u.touchTimes[0] || 240); mx.push(big); if (!(u.touchTimes[0] < 40)) dry40++;
    touch += u.touches; zone += u.inZone / u.off; w += m.score[0] > m.score[1]; g0 += m.score[0]; g1 += m.score[1]; req += u.req; ok += u.reqOk; ug += u.goals; pin += u.passIn; pgot += u.passGot;
  }
  const f = (v, d = 1) => (v / N).toFixed(d);
  console.log(`${bot.padEnd(9)} ${role.padEnd(9)} teginish ${f(touch).padStart(5)}  har ${(240 * N / Math.max(1, touch)).toFixed(0).padStart(3)} s | birinchi to'p: o'rta ${q(first, 0.5).toFixed(0)} s, yomon 10% ${q(first, 0.9).toFixed(0)} s, 40 s da kelmadi ${(100 * dry40 / N).toFixed(0)}% | eng uzun kutish o'rta ${q(mx, 0.5).toFixed(0)} s | so'rov ${f(req)}/${f(ok)} | pas berildi ${f(pin)} yetib keldi ${(100 * pgot / Math.max(1, pin)).toFixed(0)}% | zona ${(100 * zone / N).toFixed(0)}% | hisob ${f(g0, 2)}:${f(g1, 2)} g'alaba ${(100 * w / N).toFixed(0)}% gol ${f(ug, 2)}${bad ? ' BUZUQ ' + bad : ''}`);
}
