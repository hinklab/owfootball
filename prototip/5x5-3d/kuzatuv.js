/* Aqlni kuzatish: kim nima qilyapti, qayerga ketyapti, kimga pas yo'li ochiq. Faqat sinov sahifasida, karyeraga qo'shilmaydi.
   q: view.js dagi chizish vositalari. Raqamlar 5x5/aql.js dagi hisobdan, aql-olchov.js jadvali bilan bir xil */
window.Kuzatuv = function (q) {
  'use strict';
  const A = window.Aql, { g, seg, disc, proj } = q, hyp = Math.hypot, RANG = { top: '#ffc94d', hujum: '#7fd8ff', himoya: '#ffb09f' };
  const YASHIL = '#7fe3a1', SARIQ = '#ffc94d', QIZIL = '#ff7a6b', KOR = [[0, "Ochiq sherik umuman yo'q"], [1, 'Kamida ikkita ochiq sherik'], [2, 'Pas aniqligi'], [6, 'Bir teginishda pas'], [8, 'Nishon sakrashi, soniyada'], [9, "To'p ortidagi himoyachi"]]; // jadvalning ekranda turadigan qatorlari, qisqa nomi bilan
  const st = document.createElement('style'), el = document.createElement('div'); el.id = 'kuzatuv'; el.hidden = true;
  // #hud ekranga qarab o'zi kattalashadi
  st.textContent = `#kuzatuv { position: absolute; left: 16px; top: 14px; width: 372px; padding: 8px 12px; background: rgba(20,26,43,.84); color: #efe5cd; font-size: 12.5px; line-height: 1.35; }
    #kuzatuv b { font-size: 15px; } #kuzatuv table { font-size: inherit; margin-top: 4px; } #kuzatuv td, #kuzatuv th { padding: 2px 0; } #kuzatuv td + td, #kuzatuv th + th { text-align: right; white-space: nowrap; padding-left: 10px; }
    #kuzatuv th { opacity: .7; } #kuzatuv p { margin: 0; } #kuzatuv p:last-child { margin-top: 5px; opacity: .75; } #kuzatuv i { font-style: normal; font-weight: 600; } .bayram #kuzatuv { visibility: hidden; }`;
  document.head.append(st); document.getElementById('hud').append(el);
  let H = null, on = false, nom = '', izoh = '', T = 0, soni = 0, band = [];

  const ish = (m, p) => {
    if (p.stun > 0.4) return ['Yerda', 'himoya']; if (p.hm) return ['Tashlandi', 'himoya'];
    if (p.qr && p.qr.bir && m.t - p.qr.t < 0.8) return [p.qr.k === 'zarba' ? 'Bir teginishda zarba' : 'Bir teginishda pas', 'top']; // to'p ketgach ham biroz ko'rinib turadi
    if (m.prep && m.prep.i === p.i) return [m.prep.k === 'zarba' ? 'Zarba' : 'Pas beradi', 'top'];
    if (p.reja && m.b.owner === p.i) return ['Aldaydi', 'top'];
    return A.ISH[p.ish] || null;
  };
  function yozuv(x, y, z, matn, rang, k) {
    const a = proj(x, y, z); if (!a) return;
    g.save(); g.translate(a.X, a.Y); g.scale(k, k); g.font = '600 12px Bahnschrift, "Segoe UI", sans-serif'; g.textAlign = 'center'; const w = g.measureText(matn).width + 10;
    const e = { x: a.X, y: a.Y, w: (w * k) / 2 }; for (let i = 0; i < 4 && band.some((o) => Math.abs(o.x - e.x) < o.w + e.w && Math.abs(o.y - e.y) < 18 * k); i++) { e.y -= 18 * k; g.translate(0, -18); } band.push(e); // yozuvlar ustma-ust tushmasin
   
    g.fillStyle = 'rgba(20,26,43,.82)'; g.fillRect(-w / 2, -17, w, 17); g.fillStyle = rang; g.fillRect(-w / 2, -17, 3, 17); g.fillText(matn, 1, -4); g.restore();
  }
  function uzuq(x0, y0, x1, y1, rang) { const d = hyp(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d; for (let s = 0.7; s < d - 0.2; s += 0.9) { const e = Math.min(d, s + 0.5); seg(x0 + ux * s, y0 + uy * s, 0, x0 + ux * e, y0 + uy * e, 0, rang, 2.2, 0.8); } }

  return {
    get on() { return on; }, set on(v) { on = v; el.hidden = !v; T = 0; },
    yangi(aqlNomi, tugmalar) { H = A.hisob(); nom = aqlNomi; izoh = tugmalar; T = 0; },
    qadam(m) { if (H) H.qadam(m); },
    get R() { return H && H.R; },
    // pos: futbolchilarning shu kadrdagi joyi
    chiz(m, pos, dt) {
      if (!on || !H) return; band = []; const K = q.K(), b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null; soni = 0;
      if (m.phase === 'play') {
        if (o) for (const p of m.P) { // to'pli odamdan sheriklarga pas yo'llari
          if (p.team !== o.team || p === o || p.role === 'dv') continue; const l = A.yol(m, p), och = A.ochiq(m, p), [x, y] = pos[p.i], r = och ? YASHIL : l > 0.35 ? SARIQ : QIZIL;
          seg(b.x, b.y, 0, x, y, 0, r, och ? 4 : 2.4, och ? 0.85 : 0.5); if (och) { soni++; disc(x, y, 0.85, null, YASHIL, 3.4); }
        }
        for (const p of m.P) { // qayerga ketyapti
          if (p.i === m.u || p.role === 'dv' || p === o) continue; const w = ish(m, p), [x, y] = pos[p.i]; if (!w || p.stun > 0.4 || hyp(p.tx - x, p.ty - y) < 0.9) continue;
          uzuq(x, y, p.tx, p.ty, RANG[w[1]]); disc(p.tx, p.ty, 0.2, RANG[w[1]]);
        }
        for (const p of m.P.slice().sort((a, c) => pos[a.i][1] - pos[c.i][1])) { if (p.i === m.u) continue; const w = ish(m, p); if (w) yozuv(pos[p.i][0], pos[p.i][1], 2.05, w[0], RANG[w[1]], K); }
      }
      if ((T -= dt) > 0) return; T = 0.25; const R = H.R;
      el.innerHTML = `<p><b>${nom}</b></p><p>To'pli odamning ochiq sheriklari, hozir: <i style="color:${o && o.role !== 'dv' ? (soni > 1 ? YASHIL : soni ? SARIQ : QIZIL) : 'inherit'}">${o && o.role !== 'dv' ? soni : '–'}</i></p><table><tr><th>Match boshidan beri</th><th>O'lchandi</th><th>Mo'ljal</th></tr>${KOR.map(([i, n]) => { const [, f, yoz, maq, ok] = A.JADVAL[i], v = f(R); return `<tr><td>${n}</td><td style="color:${!Number.isFinite(v) ? 'inherit' : ok(v) ? YASHIL : QIZIL}">${Number.isFinite(v) ? yoz(v) : '–'}</td><td>${maq}</td></tr>`; }).join('')}</table><p>Yashil chiziq: ochiq pas yo'li, qizil: yopiq. Uzuq chiziq: qayerga ketyapti. ${izoh}</p>`;
    },
  };
};
