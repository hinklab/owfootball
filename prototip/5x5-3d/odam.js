/* OWFootball 5x5 3D: haqiqiy odam modeli, o'nala futbolchi uchun. Bitta to'r va bitta to'plam tekstura hammaga umumiy; forma rangi, teri, soch, soqol va yuz har kimniki o'ziniki.
   Ma'lumoti odam-data.js da: Rocketbox modeli, uning yurish va yugurish yozuvlari, CMU zarba yozuvlari.

   harakat.js futbolchi nima qilayotganini aytadi (tezlik, qadam fazasi, fint, zarba payti, to'p qayerda). Bu modul shu paytda haqiqiy odam tanasi
   qanday turishini uch manbadan oladi va ularni aralashtiradi:
     A: harakat.js dagi bo'g'imlar (fint, to'pni to'xtatish, darvoza bayrami kabi maxsus harakatlar);
     B: yozib olingan yurish va yugurish, tezlikka qarab aralashadi, qadami o'yin tezligiga cho'ziladi, yerdagi oyoq qimirlamaydi;
     C: yozib olingan zarba, to'pga tegish payti o'yindagi zarba payti bilan ustma-ust tushadi;
     M: to'psiz harakat, 60 ta haqiqiy yozuv ichidan shu lahzaga eng mosi (mos.js): burilish, to'xtash, joyidan ketish, yon qadam.
   Har suyakning burilishi bog'lash holatiga nisbatan saqlanadi. O'qlar: o'ng = +x, tepa = +y, oldinga = -z, metrda. */
(function () {
  'use strict';
  const T = window.THREE, { clamp } = window.Sim, PI = Math.PI, TAU = PI * 2, X = window.OdamData;
  if (!X) return;
  const ss = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, frac = (v) => v - Math.floor(v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /* ---------- Vektor va burilishlar: [x, y, z], [x, y, z, w] ---------- */

  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const d = len(a) || 1; return [a[0] / d, a[1] / d, a[2] / d]; }, lrp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qi = (q) => [-q[0], -q[1], -q[2], q[3]], ID = [0, 0, 0, 1];
  const qv = (q, v) => { const x = q[0], y = q[1], z = q[2], w = q[3], a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  const qn = (q) => { const d = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / d, q[1] / d, q[2] / d, q[3] / d]; };
  const nl = (a, b, k) => { if (k <= 0) return a; const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, r = 1 - k; return qn([a[0] * r + b[0] * s, a[1] * r + b[1] * s, a[2] * r + b[2] * s, a[3] * r + b[3] * s]); };
  const qax = (n, a) => { const s = Math.sin(a / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)]; }, qy = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
  const qft = (a, b) => { const d = dot(a, b); if (d < -0.9999) return qax(nrm(crs(a, Math.abs(a[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1])), PI); const c = crs(a, b); return qn([c[0], c[1], c[2], 1 + d]); };
  const ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));
  // y o'qi `y` bo'ylab, x o'qi `x` ga iloji boricha yaqin bo'lgan holat
  function frm(y, x) {
    y = nrm(y); let a = add(x, y, -dot(x, y)); if (len(a) < 1e-5) a = add([1, 0, 0], y, -y[0]); a = nrm(a); const z = crs(a, y);
    const m0 = a[0], m1 = a[1], m2 = a[2], m4 = y[0], m5 = y[1], m6 = y[2], m8 = z[0], m9 = z[1], m10 = z[2], tr = m0 + m5 + m10; let s;
    if (tr > 0) { s = 0.5 / Math.sqrt(tr + 1); return [(m6 - m9) * s, (m8 - m2) * s, (m1 - m4) * s, 0.25 / s]; }
    if (m0 > m5 && m0 > m10) { s = 2 * Math.sqrt(1 + m0 - m5 - m10); return [0.25 * s, (m4 + m1) / s, (m8 + m2) / s, (m6 - m9) / s]; }
    if (m5 > m10) { s = 2 * Math.sqrt(1 + m5 - m0 - m10); return [(m4 + m1) / s, 0.25 * s, (m9 + m6) / s, (m8 - m2) / s]; }
    s = 2 * Math.sqrt(1 + m10 - m0 - m5); return [(m8 + m2) / s, (m9 + m6) / s, 0.25 * s, (m1 - m4) / s];
  }

  /* ---------- Ma'lumotni ochish ---------- */

  const bayt = (s) => { const q = atob(s), u = new Uint8Array(q.length); for (let i = 0; i < q.length; i++) u[i] = q.charCodeAt(i); return u; };
  const i16 = (s) => new Int16Array(bayt(s).buffer), G = X.g, NB = G.par.length, NT = 22;
  const BPA = Array.from({ length: NB }, (_, i) => G.bp.slice(i * 3, i * 3 + 3)), TN = G.tana, BP = TN.map((i) => BPA[i]);
  // tana suyaklari: 0 tos, 1-3 umurtqa, 4 bo'yin, 5 bosh, qo'l 6 (chap) va 10 (o'ng), oyoq 14 (chap) va 18 (o'ng)
  const PEL = 0, SP1 = 1, SP2 = 2, CH = 3, NK = 4, HD = 5, AR = (s) => 6 + 4 * s, LG = (s) => 14 + 4 * s, PA = [-1, 0, 1, 2, 3, 4, 4, 6, 7, 8, 4, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
  const klip = (o) => { const a = i16(o.q), n = a.length / 4 / NT, q = []; for (let f = 0; f < n; f++) { const r = []; for (let b = 0; b < NT; b++) { const k = (f * NT + b) * 4; r.push(qn([a[k], a[k + 1], a[k + 2], a[k + 3]])); } q.push(r); } return { ...o, n, q, p: Array.from({ length: n }, (_, i) => o.p.slice(i * 3, i * 3 + 3)) }; };
  const KL = {}, ZR = {}; for (const k in X.k) KL[k] = klip(X.k[k]); for (const k in X.z) ZR[k] = klip(X.z[k]);
  // qadam yozuvi aylanma: oxiri va boshi orasidagi kichik farq butun qadamga bo'lib beriladi
  for (const k in KL) if (KL[k].T) { const c = KL[k], n = c.n, { p, q } = c, dp = sub(add(p[n - 1], add(sub(p[n - 1], p[n - 2]), sub(p[1], p[0])), 0.5), p[0]), er = q[0].map((_, b) => qm(qm(nl(qm(q[n - 1][b], qi(q[n - 2][b])), qm(q[1][b], qi(q[0][b])), 0.5), q[n - 1][b]), qi(q[0][b]))); c.p = p.map((a, i) => add(a, dp, 0.5 - i / n)); c.q = q.map((r, i) => r.map((a, b) => qm(i < n / 2 ? nl(ID, er[b], 0.5 - i / n) : nl(ID, qi(er[b]), i / n - 0.5), a))); }
  const olish = (c, t, davr) => { // t: kadr raqami (kasr)
    let a, b, k; if (davr) { t = ((t % c.n) + c.n) % c.n; a = Math.floor(t); b = (a + 1) % c.n; k = t - a; } else { t = clamp(t, 0, c.n - 1); a = Math.min(Math.floor(t), c.n - 2); b = a + 1; k = t - a; }
    return { D: c.q[a].map((q, i) => nl(q, c.q[b][i], k)), p: lrp(c.p[a], c.p[b], k) };
  };

  /* ---------- Bog'lash holatining o'lchamlari ---------- */

  const dirB = (a, b) => nrm(sub(BP[b], BP[a])), L1 = len(sub(BP[15], BP[14])), L2 = len(sub(BP[16], BP[15])), U1 = len(sub(BP[8], BP[7])), U2 = len(sub(BP[9], BP[8]));
  const HX = [[0.961, -0.04, -0.275], [0.961, 0.04, 0.275]].map(nrm), EX = [[0.684, -0.715, 0.144], [0.684, 0.715, -0.144]].map(nrm); // tizza va tirsak o'qi (yozuvdan)
  const FD = [0, 1].map((s) => { const d = sub(BP[LG(s) + 3], BP[LG(s) + 2]); return nrm([d[0], 0, d[2]]); }), AH = BP[16][1], BL = Math.hypot(BP[17][0] - BP[16][0], BP[17][2] - BP[16][2]); // oyoq uchi yo'nalishi, to'piq balandligi, to'piqdan barmoq bo'g'imigacha
  const SOLE = [0, 1].map((s) => ({ hl: [FD[s][0] * -0.066, -AH, FD[s][2] * -0.066], tp: add([0, -BP[LG(s) + 3][1], 0], FD[s], 0.205 - BL) })); // tovon (to'piqdan), uch (barmoq bo'g'imidan)
  const BI = { th: [0, 1].map((s) => qi(frm(dirB(LG(s), LG(s) + 1), HX[s]))), ca: [0, 1].map((s) => qi(frm(dirB(LG(s) + 1, LG(s) + 2), HX[s]))), ft: [0, 1].map((s) => qi(frm(FD[s], crs(FD[s], [0, 1, 0])))), ua: [0, 1].map((s) => qi(frm(dirB(AR(s) + 1, AR(s) + 2), EX[s]))), fa: [0, 1].map((s) => qi(frm(dirB(AR(s) + 2, AR(s) + 3), EX[s]))) };
  const TIK = KL.run_stop.q[KL.run_stop.n - 1], YUR = KL.walk_neutral; // tabiiy tik turish va yurish: umurtqa, yelka, bilakning o'z holati
  const NAT = Array.from({ length: NT }, (_, b) => { let q = TIK[b]; if (b >= 1 && b <= 5) q = nl(TIK[b], YUR.q[0][b], 0.35); return q; });
  // bilakning o'z o'qi atrofida buralishi: yozuvdagi o'rtacha
  const BUR = [0, 1].map((s) => { const a = AR(s), D = KL.run_neutral.q[8], rel = qm(qi(D[a + 1]), D[a + 2]), v = [rel[0], rel[1], rel[2]], th = 2 * Math.atan2(dot(v, EX[s]), rel[3]); return qm(qi(qax(EX[s], th)), rel); });
  const KFT = [0, 1].map((s) => qm(qi(YUR.q[0][AR(s) + 2]), YUR.q[0][AR(s) + 3]));

  // Panjani aniq qo'yish: d barmoqlar yo'nalishi, m kaft qaragan tomon (sahna o'qlarida)
  const KAFTQ = [0, 1].map((s) => { const n = (a) => BPA[G.nom.indexOf((s ? 'R ' : 'L ') + a)], c = n('Hand'), d = nrm(sub(n('Finger2'), c)), l = sub(n('Finger1'), n('Finger4')); return qi(frm(d, l)); });
  const kaft = (s, d, m) => qm(frm(d, crs(s ? d : m, s ? m : d)), KAFTQ[s]);

  /* ---------- Yozuvdan yurish-yugurish ---------- */

  const YR = ['walk_slow_01', 'walk_neutral', 'run_slow_01', 'run_neutral', 'run_fast_01'].map((n) => ({ ...KL[n], L: KL[n].v * KL[n].T })), TZ = { ...KL.run_fast_02, L: KL.run_fast_02.v * KL.run_fast_02.T }; // TZ: tezlanayotgandagi yugurish, gavda oldinga ko'proq egilgan
  // o'yindagi faza (0: chap oyoq tushdi, d: uzildi) yozuv fazasiga
  function warp(f, d, c) {
    const h = f < 0.5 ? 0 : 0.5; f -= h; const w = d >= 0.5, v = c >= 0.5; if (w !== v) return f + h; const a = clamp(w ? d - 0.5 : d, 0.02, 0.48), b = w ? c - 0.5 : c; return h + (f < a ? (f / a) * b : b + ((f - a) / (0.5 - a)) * (0.5 - b));
  }
  function yurish(sp, f, d, tz) { // tz: tezlanish ulushi 0..1
    let i = 0; while (i < YR.length - 2 && sp > YR[i + 1].v) i++; const a = YR[i], b = YR[i + 1], k = clamp((sp - a.v) / (b.v - a.v), 0, 1.15), k1 = Math.min(k, 1);
    const A = olish(a, warp(f, d, a.d) * a.n, true), B = olish(b, warp(f, d, b.d) * b.n, true), r = { D: A.D.map((q, j) => nl(q, B.D[j], k)), p: lrp(A.p, B.p, k1), L: mix(a.L, b.L, k1), d: mix(a.d, b.d, k1) };
    if (!(tz > 0.01)) return r; const C = olish(TZ, warp(f, d, TZ.d) * TZ.n, true); return { D: r.D.map((q, j) => nl(q, C.D[j], tz)), p: lrp(r.p, C.p, tz), L: mix(r.L, TZ.L, tz), d: mix(r.d, TZ.d, tz) };
  }

  /* ---------- To'r va material ---------- */

  const BRM = X.f.map((a) => Array.from({ length: 30 }, (_, i) => qn(a.slice(i * 4, i * 4 + 4)))), QL = G.qol, QLH = QL.map((i) => (G.nom[i][0] === 'L' ? 9 : 13)), TI = new Map(TN.map((i, k) => [i, k]));
  const YZ = Array.from({ length: NB }, (_, i) => i).filter((i) => !TI.has(i) && !QL.includes(i)), nomi = (n) => G.nom.indexOf(n);
  const QOV = ['LEyeBlinkTop', 'REyeBlinkTop'].map(nomi), KOZ = ['LEye', 'REye'].map(nomi), JAG = nomi('MJaw');

  function geom() {
    const g = new T.BufferGeometry(), p = i16(G.pos), uv = i16(G.uv), nr = new Int8Array(bayt(G.nor).buffer), sw = bayt(G.sw), f = (a, k) => Float32Array.from(a, (v) => v * k);
    g.setAttribute('position', new T.BufferAttribute(f(p, 1 / 16000), 3)); g.setAttribute('normal', new T.BufferAttribute(f(nr, 1 / 127), 3)); g.setAttribute('uv', new T.BufferAttribute(f(uv, 1 / 16384), 2));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(bayt(G.si)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(f(sw, 1 / 255), 4)); g.setAttribute('zn', new T.BufferAttribute(f(bayt(G.zn), 1), 1));
    const ix = new Uint16Array(bayt(G.idx).buffer); g.setIndex(new T.BufferAttribute(ix, 1)); g.addGroup(0, G.n0, 0); g.addGroup(G.n0, ix.length - G.n0, 1); return g;
  }
  const GL = `
    uniform vec3 uRim,uSun,uKey;varying float vZn;varying vec3 vBP;float hr=0.,ao=1.,zq=0.,nk=1.;
    float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n`;
  // boshqalarning formasi: rang joyi umumiy niqobdan (kn), raqam va gerb alohida rasmdan (uAt), ranglar uC dan
  const QF = `#include <map_fragment>
          zq=vZn;vec3 kn=texture2D(uKn,vMapUv).rgb;float so=kn.b*kn.b*2.2,old=-vNb.z;
          vec2 bu=vec2(old>0.?256.-vBP.x*1400.:768.+vBP.x*1400.,(1.43-vBP.y)*1400.),b2=vBP.x<0.?vec2(1152.-(vBP.x+.118)*2560.,128.+(.655-vBP.y)*2560.):vec2(1152.-(vBP.x-.118)*2560.,384.+(.665-vBP.y)*2560.);
          vec4 bl=texture2D(uAt,vec2(bu.x/1280.,1.-bu.y/512.))*step(abs(vBP.x),.178)*smoothstep(.04,.12,abs(old))*step(.5,vZn)*step(vZn,1.5)*step(1.075,vBP.y)*step(vBP.y,1.425),b3=texture2D(uAt,vec2(b2.x/1280.,1.-b2.y/512.))*step(abs(abs(vBP.x)-.118),.047)*step(abs(vBP.y-.66),.044)*smoothstep(.04,.12,old)*step(1.5,vZn)*step(vZn,2.5);
          if(vZn<.5){
            diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vec2(1.-vMapUv.x,vMapUv.y)).rgb,smoothstep(.1,.5,kn.r)*(1.-uKy.y))*mix(uTr,vec3(1.),kn.r*uKy.y);
            float tq=dot(vec3(abs(vBP.x)-.416,vBP.y-1.230,.019-vBP.z),vec3(.635,-.679,.369));
            if(uKy.x>.5&&vBP.y>.85){ // darvozabon: uzun yeng va qo'lqop
              zq=1.;float bur=ns(vec2(tq*46.+ns(vBP.xy*30.)*2.,vBP.z*24.)),qq=smoothstep(.2295,.2305,tq),mn=smoothstep(.2295,.2305,tq)*(1.-smoothstep(.262,.263,tq));
              vec3 ye=mix(uC[0],uC[1],.25+.2*sin(tq*900.))*(.78+.36*bur),qo=mix(uC[8],uC[2],max(mn,step(.5,fract(tq*38.))*step(.31,tq)*step(tq,.37)))*(.82+.25*ns(vBP.xy*160.));diffuseColor.rgb=mix(ye,qo,qq)*(1.-.4*smoothstep(.0025,.0,abs(tq-.2295)));
            }
          }else if(vZn<3.5){
            vec3 c=vZn<1.5?mix(uC[0],uC[1],kn.r):vZn<2.5?uC[3]:uC[5];c=mix(c,vZn<1.5?uC[2]:uC[4],kn.g);bl+=b3;c=c*(1.-bl.a)+bl.rgb;diffuseColor.rgb=c*so;
          }else diffuseColor.rgb=mix(mix(uC[6],uC[7],kn.g),vec3(.33,.38,.45),kn.r)*so;
          float teri=step(zq,.5);`;
  // boshqalarning yuzi: teri tusi, soch va qosh rangi, soqol, sochsiz bosh
  const QB = `#include <map_fragment>
          zq=vZn;float lm=dot(diffuseColor.rgb,vec3(.3,.59,.11));vec3 hn=texture2D(uHn,vMapUv).rgb;float bs=vZn<5.5?mix(hn.r,smoothstep(.03,.40,texture2D(uHn,vMapUv,4.2).r),uYz.x):0.,ka=bs*uYz.x;hn.g*=mix(1.,smoothstep(.041,.030,abs(vBP.x)),uYz.w);
          hr=vZn<5.5?smoothstep(.075,.03,lm)*smoothstep(1.62,1.66,vBP.y)*(1.-ka):0.;float teri=vZn<5.5?1.-hr:0.;ao=mix(smoothstep(.045,.20,lm),.25,hr);if(vZn>5.5)ao=.4;ao=mix(ao,1.,ka);nk=1.-.9*ka;
          if(vZn<5.5){
            float mk=ns(vMapUv*620.)*.6+ns(vMapUv*1500.)*.4,uz=smoothstep(.0,.004,length(fwidth(vMapUv)));mk=mix(mk,.5,uz);
            vec3 tr=diffuseColor.rgb*uTr,tb=vec3(.76,.352,.222)*uTr*(.88+.22*ns(vMapUv*34.)),sc=mix(uSo*(.35+lm*15.),mix(tb*.92,mix(tb*.42,uSo,.45),uYz.y*(.55+.7*mk)),uYz.x);
            float bd=hn.g*uYz.z*(.45+.9*mk),lb=(1.-smoothstep(.7,1.1,length(vec2(vBP.x/.027,(vBP.y-1.6125)/.010))))*step(vBP.z,-.09);tr*=mix(vec3(1.),vec3(.74,.72,.76),lb*clamp(uYz.z*1.3,.25,1.));tr=mix(tr,mix(tr*.46,uSo,.42),clamp(bd,0.,.82));
            tr=mix(tr,uSo*(.6+lm*3.),hn.b*.62);diffuseColor.rgb=mix(tr,sc,bs);
          }else if(vZn<6.5)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uKz,smoothstep(.36,.22,lm));`;
  const qosh = 'uniform vec3 uC[9],uTr,uSo,uKz;uniform vec4 uKy,uYz;uniform sampler2D uKn,uHn,uAt;varying vec3 vNb;\n';
  function matl(bosh, tex, U, k) { // k: boshqa futbolchining ko'rinishi; berilmasa sizniki (tayyor forma teksturasi)
    const m = new T.MeshStandardMaterial({ map: tex[bosh ? 'bc' : 'tc'], normalMap: tex[bosh ? 'bn' : 'tn'], roughness: 1, metalness: 0, shadowSide: T.BackSide }), u = { uV: { value: 0 } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uRim: U.rim, uSun: U.sun, uKey: U.key, uTm: U.t }, k ? { ...k.u, uKn: { value: tex.kn }, uHn: { value: tex.hn } } : {});
      s.vertexShader = 'attribute float zn;varying float vZn;varying vec3 vBP;uniform float uTm,uV;\n' + (k ? 'uniform vec4 uKy;varying vec3 vNb;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vZn=zn;vBP=position;${k ? `vNb=normal;{float qz=zn<.5&&position.y>.85?1.:0.,tq=dot(vec3(abs(position.x)-.416,position.y-1.230,.019-position.z),vec3(.635,-.679,.369));transformed+=objectNormal*(uKy.z*${bosh ? '0.' : '(zn<.5?1.:zn<3.5?.7:0.)'}+qz*uKy.x*(tq>.228?.0062:.0032));}` : ''}
        if(zn>.5&&zn<2.5){ // yugurganda etak va pocha hilpiraydi
          float hm=zn<1.5?smoothstep(1.10,.96,position.y)*step(abs(position.x),.25):smoothstep(.74,.58,position.y);
          float wv=sin(uTm*13.+position.x*23.-position.y*17.+position.z*9.)*.6+sin(uTm*21.+position.z*31.+position.y*11.)*.4;transformed+=objectNormal*hm*uV*(.003+.007*wv);}`);
      s.fragmentShader = GL + (k ? qosh : '') + s.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= smoothstep( -.03, .2, dot( normalize( vNormal ), directLight.direction ) );'))
        .replace('vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;', 'vec3 totalSpecular = ( reflectedLight.directSpecular + reflectedLight.indirectSpecular ) * ( zq > .5 && zq < 3.5 ? .55 : mix( .35, 1., ao ) );')
        .replace('#include <map_fragment>', k ? (bosh ? QB : QF) : `#include <map_fragment>
          zq=vZn;float teri=step(vZn,.5);${bosh ? 'float lm=dot(diffuseColor.rgb,vec3(.3,.59,.11));hr=vZn<5.5?smoothstep(.075,.03,lm)*smoothstep(1.62,1.66,vBP.y):0.;teri=vZn<5.5?1.-hr:0.;ao=mix(smoothstep(.045,.20,lm),.25,hr);if(vZn>5.5)ao=.4;diffuseColor.rgb*=mix(1.,.7,hr);' : ''}`)
        .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*nk;'))
        .replace('#include <roughnessmap_fragment>', bosh ? `float roughnessFactor=vZn<5.5?mix(.50,.66,max(hr,${k ? 'ka' : '0.'})):vZn<6.5?.10:.45;` : 'float roughnessFactor=zq<.5?.52:zq<3.5?.86:.40;')
        .replace('#include <opaque_fragment>', `vec3 vd=normalize(vViewPosition);vec3 sn=normalize(vNormal);float dn=dot(normal,vd),fr=pow(1.-min(1.,abs(dn)),3.2)*smoothstep(-.12,.10,dn);vec3 wn=inverseTransformDirection(normal,viewMatrix);
          // qolgan uch projektor (tana.js dagi bilan bir xil): yon va orqadan tushadigan oq nur
          vec3 LQ=vec3(max(0.,dot(wn,vec3(.724,.436,.535))),max(0.,dot(wn,vec3(-.692,.417,-.590))),max(0.,dot(wn,vec3(.692,.417,-.590))));outgoingLight+=diffuseColor.rgb*vec3(1.,.95,.88)*dot(LQ,vec3(.24,.32,.32))*mix(1.,.75,teri);
          float LS=ao*pow(1.-min(1.,abs(dn)),2.4)*(LQ.y+LQ.z)*step(0.,dn);float mt=step(.5,zq)*step(zq,3.5);outgoingLight+=vec3(.95,.97,1.)*LS*.19*mix(.35+.65*diffuseColor.rgb,.10+.9*diffuseColor.rgb,mt);
          if(teri>.01){float lk=dot(wn,uKey);outgoingLight+=teri*(diffuseColor.rgb*vec3(.26,.06,.025)*smoothstep(-.5,.05,lk)*(1.-smoothstep(.05,.6,lk))+diffuseColor.rgb*vec3(.17,.055,.03)*(1.-smoothstep(-.35,.35,lk)));} // teri ichidan o'tgan iliq nur
          if(vZn<5.8||vZn>6.5)outgoingLight+=uRim*fr*ao*mix(1.,.3,smoothstep(5.,20.,vViewPosition.z))*(.35+.65*smoothstep(-.4,.7,dot(wn,uSun)))*mix(.55+.45*diffuseColor.rgb,.26+.74*diffuseColor.rgb,mt);
          if(vZn>6.5)outgoingLight*=vec3(.30,.19,.165); // og'iz ichi qorong'i
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'odam5' + (bosh ? 'b' : 't') + (k ? 'k' : ''); m.userData.u = u; return m;
  }
  function tana(U, sh, k) { // sh: birinchi odam, uning to'ri va teksturalari umumiy; k: ko'rinish
    const o = sh ? { get tayyor() { return sh.tayyor; }, tex: sh.tex, geo: sh.geo, sg: sh.sg } : { tayyor: false, tex: {}, geo: geom(), sg: {} }, tex = o.tex;
    if (!sh) { let kut = Object.keys(X.t).length; for (const k in X.t) { const t = tex[k] = new T.Texture(), im = new Image(); im.onload = () => { t.needsUpdate = true; if (!--kut) o.tayyor = true; }; im.src = X.t[k]; t.image = im; t.colorSpace = k[1] === 'c' ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; } }
    if (k) k.u = { uC: { value: k.C }, uTr: { value: k.tr }, uSo: { value: k.so[0] }, uKz: { value: k.kz || new T.Vector3(1, 1, 1) }, uKy: { value: new T.Vector4(k.dv ? 1 : 0, k.tasma ? 1 : 0, k.gv || 0, 0) }, uYz: { value: new T.Vector4(k.kal || 0, k.zich || 0, k.sq || 0, k.echki ? 1 : 0) }, uAt: { value: k.at } };
    const mat = [matl(false, tex, U, k), matl(true, tex, U, k)], bones = Array.from({ length: NB }, () => { const b = new T.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), mesh = new T.SkinnedMesh(o.geo, mat);
    mesh.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), new T.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    const soch = []; if (!k || k.L[2] > 0.0015) soch.push(sochYasa(tex, U, o.sg, k, false)); if (k && k.sqL) soch.push(sochYasa(tex, U, o.sg, k, true)); for (const m of soch) mesh.add(m);
    // Sizning formangiz: null bo'lsa tayyor (Anorzor) tekstura, k bo'lsa boshqa klub ranglari. Yuz, qo'l va bilak bog'lami o'zgarmaydi
    const asl = mat[0]; let klubM = null, kq = null;
    const kiyin = (q) => {
      if (q) { if (klubM) { kq.u.uC.value = q.C; kq.u.uAt.value.dispose(); kq.u.uAt.value = q.at; } else { kq = { u: { uC: { value: q.C }, uTr: { value: new T.Vector3(1, 1, 1) }, uSo: { value: q.so[0] }, uKz: { value: new T.Vector3(1, 1, 1) }, uKy: { value: new T.Vector4(0, 1, 0, 0) }, uYz: { value: new T.Vector4(0, 0, 0, 0) }, uAt: { value: q.at } } }; klubM = matl(false, tex, U, kq); } }
      mat[0] = q ? klubM : asl; mesh.material = mat.slice();
    };
    return Object.assign(o, { mesh, mat, bones, soch, kiyin, yz: k ? yuzOl(k.yuz) : null });
  }
  // yuz shakli: bosh va yuz suyaklarining o'lchami va o'rni ozgina o'zgaradi. f: { b: [eni, bo'yi, chuqurligi], jag: [eni, bo'yi], burun: [eni, uzunligi], yonoq, qosh, chayna }
  function yuzOl(f) {
    f = f || {}; const h = f.b || [1, 1, 1], sc = {}, of = {}, q = (n, s, o) => { const i = nomi(n); sc[i] = s || [1, 1, 1]; of[i] = o || [0, 0, 0]; };
    if (f.jag) q('MJaw', [f.jag[0], f.jag[1], 1], [0, 0, 0]); if (f.burun) q('MNose', [f.burun[0], 1, f.burun[1]], [0, 0, -0.012 * (f.burun[1] - 1)]);
    for (const [n, sg] of [['R', 1], ['L', -1]]) { if (f.yonoq) q(n + 'Cheek', null, [sg * f.yonoq, 0, 0]); if (f.chayna) q(n + 'Masseter', null, [sg * f.chayna, 0, 0]); if (f.qosh) for (const m of ['InnerEyebrow', 'OuterEyebrow']) q(n + m, null, [0, f.qosh * (m[0] === 'I' ? 1 : 0.6), -0.0012]); if (f.lab) q(n + 'MouthCorner', null, [sg * f.lab, 0, 0]); } if (f.qosh) q('MMiddleEyebrow', null, [0, f.qosh, -0.0012]);
    if (f.qalin) { q('MUpperLip', [1, f.qalin, 1], [0, 0, -0.0012]); q('MBottomLip', [1, f.qalin, 1], [0, 0, -0.0012]); }
    return { h, sc: BPA.map((_, i) => { const a = sc[i] || [1, 1, 1]; return [a[0] * h[0], a[1] * h[1], a[2] * h[2]]; }), of: BPA.map((_, i) => of[i] || [0, 0, 0]) };
  }
  /* ---------- Soch: qisqa tolalar, qatlam-qatlam ---------- */

  const HL = `(uSq>.5?uL.x*smoothstep(.1,.9,texture2D(uHn,uv).g)*mix(1.,smoothstep(.041,.030,abs(position.x)),uL.z):mix(uL.x,mix(uL.y,uL.z,smoothstep(.02,-.07,position.z)),smoothstep(1.722,1.782,position.y)))`;
  function sochGeo(sq) { // sq: soqol joyi, aks holda bosh terisi
    const p = i16(G.pos), uv = i16(G.uv), nr = new Int8Array(bayt(G.nor).buffer), so = bayt(G.so), zn = bayt(G.zn), ix = new Uint16Array(bayt(G.idx).buffer), V = [], N = [], W = [], M = new Map(); let F = [];
    const at = (i) => { if (!M.has(i)) { M.set(i, V.length); V.push([p[i * 3] / 16000, p[i * 3 + 1] / 16000, p[i * 3 + 2] / 16000]); N.push(nrm([nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]])); W.push([uv[i * 2] / 16384, uv[i * 2 + 1] / 16384]); } return M.get(i); };
    for (let k = G.n0; k < ix.length; k += 3) if (sq ? [0, 1, 2].every((i) => { const a = ix[k + i], y = p[a * 3 + 1] / 16000, z = p[a * 3 + 2] / 16000; return zn[a] === 5 && y < 1.69 && y > 1.525 && z < 0.035; }) : Math.max(so[ix[k]], so[ix[k + 1]], so[ix[k + 2]]) > 50) F.push([at(ix[k]), at(ix[k + 1]), at(ix[k + 2])]);
    { // uchburchaklar bir marta bo'linib, bosh shakliga yumaloqlanadi: chetida qirra ko'rinmaydi
      const E = new Map(), mid = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (E.has(k)) return E.get(k); const m = lrp(V[a], V[b], 0.5), q = (i) => add(m, N[i], -dot(sub(m, V[i]), N[i])); V.push(lrp(m, lrp(q(a), q(b), 0.5), 0.8)); N.push(nrm(add(N[a], N[b]))); W.push([(W[a][0] + W[b][0]) / 2, (W[a][1] + W[b][1]) / 2]); E.set(k, V.length - 1); return V.length - 1; };
      F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
    }
    const QT = sq ? 9 : 20, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V.flat()), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N.flat()), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(W.flat()), 2)); g.setIndex(new T.BufferAttribute(new Uint16Array(F.flat()), 1));
    g.setAttribute('qat', new T.InstancedBufferAttribute(Float32Array.from({ length: QT }, (_, i) => i), 1)); g.instanceCount = QT; return g;
  }
  function sochYasa(tex, U, sg, k, sq) {
    const nom = sq ? 'soqol' : 'soch', g = sg[nom] || (sg[nom] = sochGeo(sq)), QT = sq ? 9 : 20;
    const m = new T.MeshStandardMaterial({ map: tex.bc, roughness: 0.62, metalness: 0, alphaToCoverage: true }), u = { uQ: { value: QT }, uSq: { value: sq ? 1 : 0 }, uHn: { value: tex.hn }, uL: { value: new T.Vector4(...(!k ? [0.0032, 0.0135, 0.0175, 0] : sq ? [k.sqL, 0, k.echki ? 1 : 0, 0.3] : k.L)) }, uYo: { value: new T.Vector3(...((k && k.yo) || [3.5, 0.28, -1])) }, uR1: { value: k ? k.so[1] : new T.Color(0.022, 0.0145, 0.0095) }, uR2: { value: k ? k.so[2] : new T.Color(0.07, 0.044, 0.027) } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uRim: U.rim, uSun: U.sun, uKey: U.key });
      s.vertexShader = 'attribute float qat;uniform float uQ,uSq;uniform vec4 uL;uniform vec3 uYo;uniform sampler2D uHn;varying float vQ,vL;varying vec3 vBP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vBP=position;vQ=(qat+.6)/uQ;vL=${HL};float ust=smoothstep(1.722,1.782,position.y)*(1.-uSq);
        vec3 oq=normalize(mix(vec3(position.x*2.,-1.,-.35),vec3(position.x*uYo.x+step(uYo.x,0.)*.8,uYo.y,uYo.z),ust));transformed+=objectNormal*vL*vQ+oq*vL*vQ*vQ*mix(.7,.95,ust);`);
      s.fragmentShader = `uniform vec3 uRim,uSun,uKey,uR1,uR2;uniform float uSq;uniform vec4 uL;uniform sampler2D uHn;varying float vQ,vL;varying vec3 vBP;float tr;
        float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n` + s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          float lm=dot(diffuseColor.rgb,vec3(.3,.59,.11)),ek=uSq>.5?smoothstep(.12,.95,texture2D(uHn,vMapUv).g)*mix(1.,smoothstep(.041,.030,abs(vBP.x)),uL.z)*.92:smoothstep(.115,.045,lm);
          vec2 g=vMapUv*mix(400.,250.,uL.w)+vec2(ns(vMapUv*60.),ns(vMapUv*60.+9.))*2.2;if(uL.w>0.){float bu=6.28*ns(vMapUv*95.)+vQ*(5.+vL*260.);g+=vec2(sin(bu),cos(bu))*uL.w*1.15*vQ;}vec2 c=floor(g),f=fract(g)-.5;float r=hs(c),tut=mix(ns(vMapUv*70.),smoothstep(.15,.8,ns(vMapUv*88.)),uL.w),h=ek*(.42+.58*r)*(.55+.62*tut),d=length(f-(vec2(hs(c+3.),hs(c+7.))-.5)*.45);
          float aw=max(length(dFdx(g)),length(dFdy(g))),bir=smoothstep(h,h-.10,vQ)*smoothstep(.60,.44,d+.30*vQ/max(h,.05)),ort=smoothstep(ek*(1.02*(.60+.55*tut)),ek*.42,vQ)*step(.02,ek);
          float al=mix(bir,ort*mix(1.,.5,uSq),smoothstep(.55,1.5,aw));al*=mix(1.,smoothstep(.0,.22,abs(dot(normalize(vNormal),normalize(vViewPosition)))),vQ*vQ);if(al<.12)discard;diffuseColor.a=al;tr=vQ;
          diffuseColor.rgb=mix(uR1,uR2,vQ*(.35+.65*r))*(.75+.5*tut);`)
        .replace('vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;', 'vec3 totalSpecular = ( reflectedLight.directSpecular + reflectedLight.indirectSpecular ) * .32;')
        .replace('#include <opaque_fragment>', `vec3 vd=normalize(vViewPosition);float dn=dot(normal,vd),fr=pow(1.-min(1.,abs(dn)),3.)*smoothstep(-.12,.10,dn);vec3 wn=inverseTransformDirection(normal,viewMatrix);
          vec3 LQ=vec3(max(0.,dot(wn,vec3(.724,.436,.535))),max(0.,dot(wn,vec3(-.692,.417,-.590))),max(0.,dot(wn,vec3(.692,.417,-.590))));outgoingLight+=diffuseColor.rgb*vec3(1.,.95,.88)*dot(LQ,vec3(.24,.32,.32));
          outgoingLight*=mix(.45,1.12,tr);outgoingLight+=uRim*fr*.22*tr*(.35+.65*smoothstep(-.4,.7,dot(wn,uSun)));
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'odamsoch4'; const o = new T.Mesh(g, m); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.frustumCulled = false; o.receiveShadow = true;
    const ko = new T.Vector3(); o.onBeforeRender = (r, s, cam) => { const e = o.matrixWorld.elements, d = ko.set(e[4] * 1.7 + e[12], e[5] * 1.7 + e[13], e[6] * 1.7 + e[14]).distanceTo(cam.position), f = cam.projectionMatrix.elements[5], k = d / f; g.instanceCount = u.uQ.value = sq ? (k < 2.2 ? QT : k < 5 ? 5 : 3) : k < 2.2 ? QT : k < 5 ? 9 : 5; };
    return o;
  }

  // Suyak matritsalari: teri bog'lash holatidan shu burilish va joyga o'tadi
  const _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3();
  function bones(O, D, P, S, qisq, yuz) { // D, P: 22 tana suyagi; qisq: panja [chap, o'ng] 0 ochiq, 1 bo'sh, 2 musht; yuz: { qov, jag, koz }
    const Z = O.yz; _s.set(S, S, S); const put = (i, d, p, c) => { let a = BPA[i]; if (c) { _s.set(S * c[0], S * c[1], S * c[2]); a = [a[0] * c[0], a[1] * c[1], a[2] * c[2]]; } const o = qv(d, a); O.bones[i].matrixWorld.compose(_p.set(p[0] - o[0] * S, p[1] - o[1] * S, p[2] - o[2] * S), _q.set(d[0], d[1], d[2], d[3]), _s); if (c) _s.set(S, S, S); };
    for (let k = 0; k < NT; k++) put(TN[k], D[k], P[k], Z && k === HD ? Z.h : null);
    const FQ = {}, FP = {};
    QL.forEach((i, n) => { const h = QLH[n], c = qisq[h === 9 ? 0 : 1], l = c <= 1 ? nl(ID, BRM[0][n], c) : nl(BRM[0][n], BRM[1][n], c - 1), d = qm(D[h], l), a = G.par[i], ha = TI.has(a), pd = ha ? D[h] : FQ[a], pp = ha ? P[h] : FP[a], p = add(pp, qv(pd, sub(BPA[i], BPA[a])), S); FQ[i] = d; FP[i] = p; put(i, d, p); });
    const hd = D[HD], hp = P[HD], hb = BP[HD]; for (const m of O.soch) m.matrixWorld.copy(O.bones[TN[HD]].matrixWorld); const nis = (i) => { const r = sub(BPA[i], hb); return Z ? [r[0] * Z.h[0] + Z.of[i][0], r[1] * Z.h[1] + Z.of[i][1], r[2] * Z.h[2] + Z.of[i][2]] : r; };
    for (const i of YZ) { let d = hd, p = add(hp, qv(hd, nis(i)), S); if (yuz) { if (QOV.includes(i)) p = add(p, qv(hd, [0, -yuz.qov * 0.0085, -yuz.qov * 0.0015]), S); else if (KOZ.includes(i)) d = qm(hd, yuz.koz); else if (yuz.jag && (i === JAG || G.par[i] === JAG)) { const r = qm(hd, qax([1, 0, 0], -yuz.jag)); if (i !== JAG) p = add(add(hp, qv(hd, nis(JAG)), S), qv(r, sub(nis(i), nis(JAG))), S); d = r; } } put(i, d, p, Z && Z.sc[i]); }
  }
  // bo'g'imlar o'rni
  const fk = (D, p, S) => { const P = [p]; for (let b = 1; b < NT; b++) P.push(add(P[PA[b]], qv(D[PA[b]], sub(BP[b], BP[PA[b]])), S)); return P; };

  /* ---------- Uch manba ---------- */

  const S3 = (a) => [a[1], a[2], -a[0]], G3 = (a) => [-a[2], a[0], a[1]], UPV = [0, 1, 0], RX = [1, 0, 0], PV = 0.15, FZ = 0.074; // o'yin o'qlari [bo'ylab, eniga, tepa] va sahna o'qlari
  const RF = [-1, 1].map((q) => nrm([q * 0.72, -0.34, -0.6])), RB = [0, 1].map((s) => qft(dirB(AR(s) + 1, AR(s) + 2), RF[s])), HIPM = sub(lrp(BP[14], BP[18], 0.5), BP[0]);
  const ikki = (a, b, l1, l2, h) => { // ikki bo'g'im: [tizza, uchi], h: bukilish tomoni
    let e = sub(b, a), d = len(e) || 1e-3; e = [e[0] / d, e[1] / d, e[2] / d]; d = clamp(d, Math.abs(l1 - l2) + 0.05, (l1 + l2) * 0.9985); const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), r = Math.sqrt(Math.max(0, l1 * l1 - k * k)), n = nrm(add(h, e, -dot(h, e))); return [add(add(a, e, k), n, r), add(a, e, d), e];
  };

  // A: harakat.js bergan bo'g'imlardan
  function manbaA(o, v, S) {
    const D = [], h = v.h, hl = o.legs.map((l) => S3(l.hip)), sh = o.arms.map((a) => S3(a.sho)), U = S3(o.U), Up = o.Up ? S3(o.Up) : U, pel = frm(Up, sub(hl[1], hl[0])), ch = frm(U, sub(sh[1], sh[0]));
    D[PEL] = pel; D[SP1] = qm(nl(pel, ch, 0.3), NAT[SP1]); D[SP2] = qm(nl(pel, ch, 0.65), NAT[SP2]); D[CH] = qm(ch, NAT[CH]);
    const r = nrm(crs([o.look[1], 0, -o.look[0]], UPV)); D[HD] = frm(qv(qax(r, -0.72 * o.dn), nrm(lrp(U, UPV, 0.62 * (1 - (o.bu || 0))))), r); D[NK] = nl(D[CH], D[HD], 0.5);
    const p = sub(add(lrp(hl[0], hl[1], 0.5), UPV, -0.012 * h), [0, 0, 0]), po = qv(pel, HIPM), P0 = add(p, po, -S), an = [], hx = [], qo = [];
    for (let s = 0; s < 2; s++) {
      const a = o.arms[s], u = nrm(sub(S3(a.el), sh[s])), f = nrm(sub(S3(a.ha), S3(a.el))), c = crs(u, f), b = len(c), ud = qv(qi(ch), u), k = AR(s), n0 = qv(qm(ch, qm(qft(RF[s], ud), RB[s])), EX[s]);
      let n = b > 1e-3 ? [c[0] / b, c[1] / b, c[2] / b] : n0; n = nrm(lrp(n0, n, ss((b - 0.12) / 0.3)));
      D[k] = qm(qm(ch, qm(qax([0, 0, 1], (s ? 1 : -1) * (0.34 * ss((ud[1] + 0.35) / 1.2) + 0.34 * ss((ud[1] - 0.15) / 0.75))), qy((s ? 1 : -1) * 0.3 * ss((-ud[2] - 0.35) / 0.6)))), NAT[k]); D[k + 1] = qm(frm(u, n), BI.ua[s]); D[k + 2] = qm(frm(f, n), BI.fa[s]); D[k + 3] = qm(D[k + 2], KFT[s]); qo.push(S3(a.ha));
      const l = o.legs[s], A = S3(l.an), kn = S3(l.kn), fd = nrm(sub(S3(l.toe), S3(l.heel))), j = LG(s), ax = S3(l.ax), q = frm(fd, add(crs(fd, nrm(sub(kn, A))), ax, 0.3)), up = qv(q, [0, 0, 1]);
      D[j + 2] = qm(q, BI.ft[s]); const bl = add(add(A, fd, PV * h), up, -FZ * h), pit = Math.asin(clamp(-fd[1], -1, 1)), k2 = clamp((0.1 - bl[1]) / 0.05, 0, 1);
      D[j + 3] = pit > 0 ? qm(qax(qv(q, RX), Math.min(0.95, pit) * k2), D[j + 2]) : D[j + 2]; an.push(add(add(bl, fd, -BL * S), up, AH * S)); hx.push(ax);
    }
    return { D, p: P0, an, hx, qo };
  }

  // B: yozilgan yurish va yugurish, o'yin tezligi va burilishiga moslab
  const prj = (o, k, to, w, dt) => { const u = k + '_', d0 = o[k] - to, w0 = ((o[u] || 0) + w * d0) * dt, e = Math.exp(-w * dt); o[k] = to + (d0 + w0) * e; o[u] = ((o[u] || 0) - w * w0) * e; }; // silliq yetib borish
  const holatB = () => ({ tz: 0, dy: 0, b: 0, f: -1, af: 0, ar: 0 });
  function manbaB(v, S, z, dt, tez) {
    const th = v.th, sp = v.sp, rs = Math.max(0.8, v.rate || v.rs); prj(z, 'tz', ss((v.af - 1.2) / 4.5) * ss((sp - 2.4) / 2), 9, dt); if (z.f < 0) z.f = frac(v.ph + v.po); { let e = frac(v.ph + v.po * 0.25) - z.f; e -= Math.round(e); const n = dt * rs * (1 + clamp(e * 7, -0.5, tez ? 3 : 1)); z.f = frac(z.f + (e > 0 && n > e + dt * rs ? e + dt * rs : n)); } // qadam ritmi keskin sakramaydi
    const f = z.f, de = z.de = Math.min(v.d, sp > 1.5 ? (0.9 * S * rs) / sp : 1), K = yurish(Math.max(sp, 0.55), f, de, z.tz), D = K.D.slice(), rt = rs, kap = clamp((sp * de) / (rt * K.L * K.d), 0.35, 1.32), p = [K.p[0] * S, K.p[1] * S, K.p[2] * S], P = fk(D, p, S);
    const be = sp > 0.4 ? wrap(Math.atan2(v.vy, v.vx) - th) : 0; z.b += wrap((Math.abs(be) > 1.9 ? 0 : clamp(be, -1.15, 1.15)) * ss((sp - 0.4) / 0.6) - z.b) * (1 - Math.exp(-dt * 14));
    const an = [0, 1].map((s) => { const a = P[LG(s) + 2]; return [a[0], a[1], p[2] + (a[2] - p[2]) * kap]; }), hx = [0, 1].map((s) => qv(D[LG(s)], HX[s]));
    // tos va oyoqlar yurayotgan tomonga, ko'krak qarayotgan tomonga
    const yo = (k) => qy(-z.b * k), ql = yo(1), pm = [p[0], 0, p[2]], legs = [14, 15, 16, 17, 18, 19, 20, 21]; for (const j of legs) D[j] = qm(ql, D[j]); D[PEL] = qm(yo(0.8), D[PEL]); D[SP1] = qm(yo(0.5), D[SP1]); D[SP2] = qm(yo(0.22), D[SP2]);
    for (let s = 0; s < 2; s++) { an[s] = add(pm, qv(ql, sub(an[s], pm))); hx[s] = qv(ql, hx[s]); }
    // tezlanishda butun tana shu tomonga yotadi: og'irlik kuchi oyoq ostidan o'tishi kerak
    prj(z, 'af', clamp((v.af > 0 ? 0.058 - 0.03 * z.tz : 0.058) * v.af, -0.3, 0.3), 15, dt); prj(z, 'ar', clamp(0.052 * v.ar, -0.42, 0.42), 15, dt); const af = z.af, ar = z.ar, Lq = qm(qax([0, 0, 1], -ar), qax(RX, -af));
    for (let s = 0; s < 2; s++) { const a = add(p, qv(Lq, sub(an[s], p))); a[1] = an[s][1]; an[s] = a; hx[s] = qv(Lq, hx[s]); }
    const Lk = nl(ID, Lq, 0.3); for (let i = 0; i < NT; i++) D[i] = qm(i === 16 || i === 17 || i === 20 || i === 21 ? Lk : Lq, D[i]); z.dy = -(p[1] - AH * S) * (1 - Math.cos(af) * Math.cos(ar));
    // qolgan holatlar (past turish, to'pni to'sish, chayqalish) umurtqaga qo'shiladi
    const gw = ss((sp - 1.6) / 1.1), gs = ss((sp - 3.5) / 3.6), xf = clamp(v.lf - (0.05 + 0.07 * gw * v.fw + 0.05 * gs) - 0.07 * v.af, -0.35, 0.55), xr = clamp(v.ll - 0.047 * v.ar, -0.4, 0.4), tw = -0.62 * v.ld;
    [[SP1, 0.34], [SP2, 0.67], [CH, 1], [NK, 1], [HD, 0.6], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1], [12, 1], [13, 1]].forEach(([b, k]) => { D[b] = qm(qm(qy(tw * k), qm(qax([0, 0, 1], -xr * k), qax(RX, -xf * k))), D[b]); });
    const q0 = qy(-th), o = [v.y, 0, -v.x], low = 0.17 * Math.min(1.5, Math.max(0, v.low)) * v.h; for (let i = 0; i < NT; i++) D[i] = qm(q0, D[i]);
    const W = add(o, qv(q0, add(p, UPV, z.dy - low))); for (let s = 0; s < 2; s++) { an[s] = add(o, qv(q0, an[s])); hx[s] = qv(q0, hx[s]); an[s][1] += v.z; } W[1] += v.z;
    return { D, p: W, an, hx };
  }

  const KOZ_ = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17];
  // M: yozuvlar ichidan tanlangan harakat. O'yin qayoqqa olib borayotgani va oyoqlarning hozirgi holati bo'yicha qidiriladi
  const MM = window.Mos ? window.Mos({ bayt, i16, qm, qi, qn, nl, lrp, fk, NT, KL, olish, KOZ: KOZ_, ILOJ: ['walk_slow_01', 'walk_neutral', 'run_slow_01', 'run_neutral', 'run_fast_01', 'run_fast_02'] }) : null;
  function manbaM(v, S, z, dt, oy, ov) { // z: { k: o'ynatgich, b, af, ar }; oy, ov: oyoqlarning hozirgi o'rni va tezligi (tosga nisbatan, dunyoda)
    const th = v.th, sp = v.sp, c = Math.cos(th), s = Math.sin(th), yol = [], bur = [], V = [v.vx, v.vy], N = v.mq || V, R = [0, 0], e = wrap((v.tt === undefined ? th : v.tt) - th), Yt = qy(th), ich = (x, y) => [y * c - x * s, -(x * c + y * s)]; let ax = v.ax || 0, ay = v.ay || 0;
    for (let k = 1; k <= 6; k++) { const dx = N[0] - V[0], dy = N[1] - V[1], l = Math.hypot(dx, dy), m = 0.72; if (k > 1 || Math.hypot(ax, ay) < 0.5) { const q = l > m ? m / l : 1; V[0] += dx * q; V[1] += dy * q; } else { V[0] += ax * 0.1; V[1] += ay * 0.1; } R[0] += V[0] * 0.1; R[1] += V[1] * 0.1; if (k % 2 === 0) { yol.push(ich(R[0] / S, R[1] / S)); bur.push(clamp(e * (1 - Math.exp(-0.5 * k)), -0.6 * k, 0.6 * k)); } }
    const [vx, vz] = ich(v.vx / S, v.vy / S), yon = (a, h) => { const r = qv(Yt, a); return [r[0] / S, r[1] / S + h, r[2] / S]; }, K = MM.qadam(z.k, { vx, vz, yol, bur, him: v.dvm ? 0 : clamp(v.gd, 0, 1), sp: sp / S, oy: oy && oy[0] ? oy.map((a) => yon(a, z.hp)) : null, ov: ov && ov[0] ? ov.map((a) => yon(a, 0)) : null }, dt);
    const D = K.D.slice(), p = [K.p[0] * S, K.p[1] * S, K.p[2] * S], P = fk(D, p, S), w = ss((K.cv - 0.5) / 0.6) * ss((sp - 0.4) / 0.5), u = K.cv > 0.05 ? [K.v[0] / K.cv, 0, K.v[1] / K.cv] : [0, 0, -1], kt = mix(1, clamp(sp / (S * K.cv * z.k.r + 1e-3), 0.55, 1.35), w); z.kap = z.kap === undefined || z.k.sw < 1 ? kt : z.kap + (kt - z.kap) * (1 - Math.exp(-dt * 10)); const kap = z.kap;
    const be = w > 0 ? wrap(Math.atan2(vx, -vz) - Math.atan2(K.v[0], -K.v[1])) : 0; z.b += ((Math.abs(be) > 1.5 ? 0 : clamp(be, -0.7, 0.7)) * w - z.b) * (1 - Math.exp(-dt * 12));
    const an = [0, 1].map((s) => { const a = P[LG(s) + 2], q = ((a[0] - p[0]) * u[0] + (a[2] - p[2]) * u[2]) * (kap - 1); return [a[0] + u[0] * q, a[1], a[2] + u[2] * q]; }), hx = [0, 1].map((s) => qv(D[LG(s)], HX[s]));
    const yo = (k) => qy(-z.b * k), ql = yo(1), pm = [p[0], 0, p[2]]; for (let j = 14; j < 22; j++) D[j] = qm(ql, D[j]); D[PEL] = qm(yo(0.8), D[PEL]); D[SP1] = qm(yo(0.5), D[SP1]); D[SP2] = qm(yo(0.22), D[SP2]);
    for (let s = 0; s < 2; s++) { an[s] = add(pm, qv(ql, sub(an[s], pm))); hx[s] = qv(ql, hx[s]); }
    // yozuvdagi odam o'zi yotib buriladi; o'yindagi tezlanish undan keskin bo'lsa, faqat ortig'i qo'shiladi
    prj(z, 'af', clamp(0.04 * (v.af + K.a[1]), -0.2, 0.2), 12, dt); prj(z, 'ar', clamp(0.045 * (v.ar - K.a[0]), -0.3, 0.3), 12, dt); const Lq = qm(qax([0, 0, 1], -z.ar), qax(RX, -z.af)), Lk = nl(ID, Lq, 0.3);
    for (let s = 0; s < 2; s++) { const a = add(p, qv(Lq, sub(an[s], p))); a[1] = an[s][1]; an[s] = a; hx[s] = qv(Lq, hx[s]); }
    for (let i = 0; i < NT; i++) D[i] = qm(i === 16 || i === 17 || i === 20 || i === 21 ? Lk : Lq, D[i]);
    const tw = -0.35 * v.ld; [[SP1, 0.34], [SP2, 0.67], [CH, 1], [NK, 1], [HD, 0.8], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1], [12, 1], [13, 1]].forEach(([b, k]) => { D[b] = qm(qy(tw * k), D[b]); });
    const q0 = qy(-th), o = [v.y, 0, -v.x], low = 0.17 * Math.min(1.5, Math.max(0, v.low - 0.45 * v.gd)) * v.h, dy = -(p[1] - AH * S) * (1 - Math.cos(z.af) * Math.cos(z.ar)); for (let i = 0; i < NT; i++) D[i] = qm(q0, D[i]);
    const W = add(o, qv(q0, add(p, UPV, dy - low))); for (let s = 0; s < 2; s++) { an[s] = add(o, qv(q0, an[s])); hx[s] = qv(q0, hx[s]); an[s][1] += v.z; } W[1] += v.z;
    return { D, p: W, an, hx, k: K.k, hv: K.hv, f: K.f, nom: K.nom };
  }

  // C: yozilgan zarba. Chap oyoq uchun yozuv ko'zgudek ag'dariladi
  const kozgu = (o) => ({ D: KOZ_.map((i) => { const q = o.D[i]; return [q[0], -q[1], -q[2], q[3]]; }), p: [-o.p[0], o.p[1], o.p[2]] });
  // Tana o'yin tezligida ketaveradi, yozuvdan gavda burilishi va oyoqning tosga nisbatan yo'li olinadi; to'pga tegish joyi aniq to'g'rilanadi
  const TEG = 0.022, TR = 0.11, ZT = {}; for (const n in ZR) { const c = ZR[n], o = olish(c, (TEG - c.t0) * c.fps), P = fk(o.D, o.p, 1); ZT[n] = sub(P[20], P[0]); }
  function manbaC(v, act, now, S, z) {
    const tau = now - act.ti, q = act.q, qs = q > 0 ? 1 : 0, j = LG(qs), u = act.u, e = tau < 0 ? tau * clamp(0.3 / Math.max(0.05, act.T), 1, 1.75) : tau, ich = act.pas || u === 'burama' || u === 'ichki', n = act.pas || u === 'oshirma' ? '10_02' : act.pw > 0.72 ? '11_01' : act.pw > 0.55 ? '10_06' : '10_05', c = ZR[n]; let o = olish(c, (e + TEG - c.t0) * c.fps); if (q < 0) o = kozgu(o);
    const P = fk(o.D, [o.p[0] * S, o.p[1] * S, o.p[2] * S], S), am = act.pas ? 0.62 : u === 'oshirma' ? 0.72 : 1, kl = act.pas ? 0.62 : 0.8, face = act.a + clamp(wrap(act.face - act.a), -0.4, 0.4) * 0.5, Y = qy(-face), D = o.D.map((d) => qm(Y, d));
    const mos = (r) => qv(Y, [r[0] * kl, r[1], r[2]]), r0 = mos([ZT[n][0] * q * S, ZT[n][1] * S, ZT[n][2] * S]); let r = mos(sub(P[j + 2], P[0])); r = lrp(r0, r, am);
    // kaft: ichki tomon bilan uzatishda uchi tashqariga, kuchli zarbada pastga va oldinga qaraydi
    const k = ss((e + 0.16) / 0.1) * (1 - ss((e - 0.09) / 0.16)), ya = -act.a - q * (ich ? (u === 'burama' ? 1.0 : 1.3) : u === 'oshirma' ? 0.6 : 0.42), pi = ich ? -0.08 : u === 'oshirma' ? -0.3 : -0.78, fd = nrm([-Math.sin(ya) * Math.cos(pi), Math.sin(pi), -Math.cos(ya) * Math.cos(pi)]), rt = [Math.cos(ya), 0, -Math.sin(ya)], tp = crs(rt, fd), fq = qm(frm(fd, rt), BI.ft[qs]);
    D[j + 2] = nl(D[j + 2], fq, k); D[j + 3] = nl(D[j + 3], D[j + 2], k);
    const B = S3(act.B || act.p || [v.x, v.y, 0]), d = [Math.sin(act.a), 0, -Math.cos(act.a)], K = ich ? [B[0] - d[0] * (TR + 0.045) - fd[0] * 0.075, B[1] + 0.145, B[2] - d[2] * (TR + 0.045) - fd[2] * 0.075] : [B[0] - d[0] * TR - fd[0] * 0.085 - tp[0] * 0.045, B[1] + (u === 'oshirma' ? 0.13 : 0.155), B[2] - d[2] * TR - fd[2] * 0.085 - tp[2] * 0.045];
    return { D, r, r0, K, y: P[0][1], hx: qv(D[j], HX[qs]), e, tau, qs };
  }

  /* ---------- Bitta futbolchi: aralashtirish, oyoqni yerga qadash, yozish ---------- */

  // Oyoq to'pning ichiga kirsa, uni sirtgacha itaradi (kaft: tovondan uchigacha bo'lgan silindr, boldirning pastki qismi ham)
  function itar(z, s, a, q, C, S, w, dt, yangi, yum = 0) { // yum: to'pga tegayotgan oyoqda to'pning ezilishi (m)
    const o = z.it || (z.it = [[0, 0, 0], [0, 0, 0]]), up = qv(q, UPV); let to = [0, 0, 0];
    if (Math.abs(a[0] - C[0]) < 0.45 && Math.abs(a[2] - C[2]) < 0.45 && w > 0.01) for (let k = 0; k < 2; k++) {
      const A = add(a, to), h = add(A, qv(q, [FD[s][0] * -0.03, -0.068, FD[s][2] * -0.03]), S), t = add(A, qv(q, [FD[s][0] * 0.18, -0.07, FD[s][2] * 0.18]), S);
      for (const [b, e, r] of [[h, t, 0.043], [A, add(A, up, 0.16), 0.045]]) { const u = sub(e, b), k2 = clamp(dot(sub(C, b), u) / dot(u, u), 0, 1), n = sub(add(b, u, k2), C), l = len(n) || 1e-3, d = TR + r * S - l - yum; if (d > 0) { if (n[1] < 0) n[1] = 0; const m = len(n) || 1; to = add(to, n, (d * w) / m); } }
    }
    if (yangi) o[s] = to; else { const e = sub(to, o[s]), l = len(e), m = (len(to) > len(o[s]) ? 12 : 2.5) * dt; o[s] = l > m ? add(o[s], e, m / l) : to; }
    return o[s];
  }

  function odam(U, sh, k) { // sh: birinchi yaratilgan odam (to'ri va teksturasi umumiy), k: ko'rinish
    const O = tana(U, sh && sh.O, k), z = { b: holatB(), m: { k: MM && MM.yangi(), b: 0, af: 0, ar: 0, hp: 0.86, w: 0 }, av: [null, null], c: { act: null, d: [0, 0, 0] }, w: 0, dr: 0, old: null, x: 0, y: 0, T: null, V: null, o: [0, 0, 0], o_: [0, 0, 0], wc: 0, wl: 0, an: [null, null], hx: [null, null], oy: [0, 1].map(() => ({ st: false, off: [0, 0], pr: null, k: 0, cy: 0, up: 0 })), qi: [1, 1], jag: 0, ko: [0, 0] };
    const pr = (o, k, to, w, dt) => { const u = k + '_', d0 = o[k] - to, w0 = ((o[u] || 0) + w * d0) * dt, e = Math.exp(-w * dt); o[k] = to + (d0 + w0) * e; o[u] = ((o[u] || 0) - w * w0) * e; };
    function update(v, now, x) { // x: { mine, vis } o'yindan qo'shimcha ma'lumot
      const o = v.pose, S = v.h * 1.02, dt = Math.min(0.05, v.dt || 0), act = v.act, sp = v.sp, yangi = !z.old || Math.hypot(v.x - z.x, v.y - z.y) > 1.5;
      z.x = v.x; z.y = v.y;
      const A = manbaA(o, v, S), kick = act && act.k === 'tep' && !/^(tovon|tashqi|yonhavo)$/.test(act.u), oyoq = kick && !/^(uch|trivela|havodan)$/.test(act.u), be = Math.abs(sp > 0.4 ? wrap(Math.atan2(v.vy, v.vx) - v.th) : 0);
      const band = act && !/^(tep|qabul|chiq)$/.test(act.k) ? 1 : 0, mx = Math.max(v.D, v.S, v.by, v.yo, v.bl, v.sr, 0.9 * v.st, 0.85 * v.sh, 0.7 * v.gd * (1 - ss((sp - 3) / 1.8)) * (1 - z.m.w), v.hol, v.z > 0.03 && !(act && act.k === 'tep') ? 0.6 : 0, v.tnw || 0, act && act.k === 'tep' && !kick ? 1 : 0);
      z.w = yangi ? 0 : z.w + clamp((band ? 0 : 1 - mx) - z.w, -dt * 9, dt * 6); const wB = ss(z.w) * ss((sp - 0.25) / 0.6) * ss((2.0 - be) / 0.5);
      // zarba boshqa harakat bilan uzilsa ham birdan yo'qolmaydi: vazni pasayguncha davom etadi
      const za = kick ? act : z.wc > 0.01 ? z.c.act : null, tau = za ? now - za.ti : 9, D = [], an = [], hx = []; { const a = kick ? ss((tau + act.T) / (0.6 * act.T)) : 0, c = a * (1 - ss((tau - 0.22) / 0.21)) * (oyoq ? 1 : 0.6), l = oyoq ? a * (1 - ss((tau - mix(0.2, 0.1, ss((sp - 2) / 2))) / 0.2)) : 0; z.wc = yangi ? c : z.wc + clamp(c - z.wc, -9 * dt, 24 * dt); z.wl = yangi ? l : z.wl + clamp(l - z.wl, -10 * dt, 24 * dt); } const wC = z.wc, wL = z.wl;
      // to'psiz futbolchi yozuvlar ichidan tanlangan harakatda, to'p oyog'idagi esa to'pga moslangan qadamda
      const m = z.m; if (yangi) { m.w = 0; m.k = MM && MM.yangi(); } m.w = clamp(m.w + (MM && v.mm && wB > 0.001 ? 7 : -8) * dt, 0, 1); const wM = ss(m.w);
      if (wB <= 0.001 || wM > 0.999) z.b.f = -1; let B = wB > 0.001 && wM <= 0.999 ? manbaB(v, S, z.b, dt, act && act.k === 'tep' && now < act.ti) : null, Mx = null;
      if (wB > 0.001 && wM > 0) { m.hp = z.T ? z.T[1] / S : 0.86; Mx = manbaM(v, S, m, dt, z.an, z.av); B = B ? { D: B.D.map((q, i) => nl(q, Mx.D[i], wM)), p: lrp(B.p, Mx.p, wM), an: [0, 1].map((s) => lrp(B.an[s], Mx.an[s], wM)), hx: [0, 1].map((s) => nrm(lrp(B.hx[s], Mx.hx[s], wM))) } : Mx; v.mf = wM > 0.5 && Mx.f >= 0 ? Mx.f : -1; } else { if (m.k) m.k.i = -1; m.w = 0; v.mf = -1; }
      const C = za && wC > 0.001 ? manbaC(v, za, now, S, z.c) : null;
      let p = A.p.slice(); const arm = o.arms.map((a) => 1 - (a.ov || 0));
      for (let i = 0; i < NT; i++) { let q = A.D[i]; if (B) { const w = i >= 14 ? 0 : i >= 6 ? wB * arm[i >= 10 ? 1 : 0] : i === HD ? 0.25 * wB : i === NK ? 0.6 * wB : wB; if (w) q = nl(q, B.D[i], w); } if (C && i < 14) q = nl(q, C.D[i], wC * (i === HD ? 0.8 : za.pas ? 0.72 : 1)); D.push(q); }
      if (B) p = lrp(p, B.p, wB);
      if (C) { // to'pga tegish joyi bilan yozuvdagi oyoq orasidagi farq tegish atrofida silliq qo'shiladi
        p[1] = mix(p[1], C.y + v.z, wC * 0.7); const c = z.c; if (c.act !== za) { c.act = za; c.d = null; } if (C.tau < 0 || !c.d) { const t = Math.max(0, -C.tau), k = sub(sub(C.K, [p[0] + v.vy * t, p[1], p[2] - v.vx * t]), C.r0), l = len(k); c.d = l > 0.5 ? [k[0] * 0.5 / l, k[1] * 0.5 / l, k[2] * 0.5 / l] : k; } }
      // o'yindagi tezlik bir zumda o'zgarsa ham tananing og'irligi bor: haddan ortiq zarb silliq yopiladi (bir necha sm)
      if (yangi || !z.T) { z.V = null; z.o = [0, 0, 0]; z.o_ = [0, 0, 0]; z.T = p.slice(); } else if (dt > 0) { const V = [0, 1, 2].map((k) => (p[k] - z.T[k]) / dt); if (z.V) for (let k = 0; k < 3; k++) { const d = V[k] - z.V[k], m = 38 * dt; if (Math.abs(d) > m) z.o_[k] -= d - Math.sign(d) * m; } z.V = V; z.T = p.slice(); const e = Math.exp(-20 * dt); for (let k = 0; k < 3; k++) { const w = (z.o_[k] + 20 * z.o[k]) * dt, a = z.o[k]; z.o[k] = clamp((a + w) * e, -0.13, 0.13); z.o_[k] = (z.o_[k] - 20 * w) * e; } }
      const so = z.o; p = add(p, so);
      for (let s = 0; s < 2; s++) { // oyoqlar: har manbaning to'piq o'rni, tizza o'qi va kafti
        const g = v.legs[s], j = LG(s), w = B ? wB * (1 - clamp(g.pk || 0, 0, 1)) : 0; let a = A.an[s], h = A.hx[s], f = A.D[j + 2], t = A.D[j + 3];
        if (!g.st) a = [a[0] + so[0] * (1 - (g.pk || 0)), a[1], a[2] + so[2] * (1 - (g.pk || 0))]; if (w) { a = lrp(a, [B.an[s][0] + so[0], B.an[s][1], B.an[s][2] + so[2]], w); h = lrp(h, B.hx[s], w); f = nl(f, B.D[j + 2], w); t = nl(t, B.D[j + 3], w); }
        if (C && s === C.qs && wL) { const k = Math.exp(-((C.tau / (C.tau < 0 ? 0.13 : 0.1)) ** 2)), c = add(add(p, C.r), z.c.d, k); a = lrp(a, c, wL); h = lrp(h, C.hx, wL); f = nl(f, C.D[j + 2], wL); t = nl(t, C.D[j + 3], wL); }
        h = nrm(h); if (!yangi && z.an[s]) { // oyoq tosga nisbatan odamnikidan tez harakat qilmaydi, tizza ag'darilmaydi
          const r = sub(a, p), e = sub(r, z.an[s]), l = len(e), m = (wL > 0.2 || (act && act.k === 'tep') ? 26 : 9 + 1.1 * sp) * dt; if (l > m) a = add(add(p, z.an[s]), e, m / l); const b = Math.acos(clamp(dot(h, z.hx[s]), -1, 1)), n = 0.02 + 16 * dt; if (b > n) h = nrm(lrp(z.hx[s], h, n / b)); }
        { const r = sub(a, p); z.av[s] = !yangi && z.an[s] && dt > 0 ? sub(r, z.an[s]).map((k) => k / dt) : null; } z.an[s] = sub(a, p); z.hx[s] = h; an.push(a); hx.push(h); D[j + 2] = f; D[j + 3] = t;
      }
      if (z.old && !yangi) for (const i of [16, 17, 20, 21]) { const lim = 0.02 + (i & 1 ? 20 : 28) * dt, a = ang(z.old[i], D[i]); if (a > lim) D[i] = nl(z.old[i], D[i], lim / a); }
      // yerdagi oyoq qimirlamaydi: tegib turgan nuqtasi (tovon yoki oyoq uchi) shu joyida qoladi
      for (let s = 0; s < 2; s++) {
        const y = z.oy[s], g = v.legs[s], j = LG(s), hl = add(an[s], qv(D[j + 2], SOLE[s].hl), S), bl = add(an[s], qv(D[j + 2], sub(BP[j + 3], BP[j + 2])), S), tp = add(bl, qv(D[j + 3], SOLE[s].tp), S), k = hl[1] < bl[1] - 0.004 ? 0 : 1, c = k ? bl : hl;
        const fb = frac(z.b.f + s * 0.5), bM = !!Mx && wM > 0.5, yk = bM && (Mx.k >> s) & 1; if (!yk) y.uz = false; else if (y.st && Math.hypot(y.off[0], y.off[1]) > 0.24) y.uz = true; // uz: yozuv o'yindan juda uzoqlashdi, oyoq qayta qadam tashlaydi
        const sB = B && (bM ? !y.uz && (y.st ? yk || y.v < 0.7 : yk && (y.v || 0) < 2.4) : fb < z.b.de), sA = g.st && v.z < 0.02, st = !yangi && v.D < 0.05 && v.S < 0.05 && v.by < 0.05 && !(C && s === C.qs && wL > 0.4) && (wB > 0.5 ? sB : sA) && !((g.pk || 0) > 0.3) && !(v.te && v.te[s] && v.te[s].k > 0.3) && c[1] < 0.12;
        if (st && y.st && y.pr) { y.off[0] = y.pr[k][0] - c[0]; y.off[1] = y.pr[k][1] - c[2]; } else if (!st) { const e = Math.exp(-dt * 15); y.off[0] *= e; y.off[1] *= e; }
        if (sp < 0.3 && st) { const e = Math.exp(-dt * 1.3); y.off[0] *= e; y.off[1] *= e; } if (yangi) y.off = [0, 0];
        const l = Math.hypot(y.off[0], y.off[1]); if (l > 0.3) { y.off[0] *= 0.3 / l; y.off[1] *= 0.3 / l; } y.st = st; y.hv = bM ? Mx.hv[s] : 0; y.pr = [hl, bl].map((a) => [a[0] + y.off[0], a[2] + y.off[1]]); y.k = k;
        const vx = dt > 0 && y.an && !yangi ? Math.hypot(an[s][0] - y.an[0], an[s][2] - y.an[2]) / dt : 0; y.v = yangi ? 0 : (y.v || 0) + (vx - (y.v || 0)) * (1 - Math.exp(-dt * 40)); y.an = an[s].slice(); // havodagi oyoq tez o'tayotganda maysaga ishqalanmaydi
        const lo = Math.min(hl[1], bl[1], tp[1]) - 0.004, kl = bM && !st ? (y.uz ? 0.05 : Math.max(0.05 * Math.sin(PI * Mx.hv[s]), 0.03 * ss((y.v - 0.5) / 1.6))) : 0; y.kl = yangi ? kl : (y.kl || 0) + (kl - (y.kl || 0)) * (1 - Math.exp(-dt * 30)); const to = st ? -lo : Math.max(0, (bM ? kl : 0.03 * ss((y.v - 0.5) / 1.6)) * (v.S > 0.05 || v.D > 0.05 || v.by > 0.05 ? 0 : 1) - lo); y.cy = yangi ? to : Math.max(y.cy + (to - y.cy) * (1 - Math.exp(-dt * 26)), -lo + y.kl * 0.7 > 0 ? -lo + y.kl * 0.7 : -9); an[s] = add(an[s], [y.off[0], clamp(y.cy, -0.12, 0.3), y.off[1]]);
      }
      // to'pga tegish: butsaning tegadigan nuqtasi rejadagi joyga aniq keladi; tegmayotgan oyoq esa to'pning ichidan o'tmaydi
      const hp = [0, 1].map((s) => add(p, qv(D[PEL], sub(BP[LG(s)], BP[0])), S)), R = (L1 + L2) * S, E = v.te || [null, null], suril = [0, 0]; let need = 0;
      for (let s = 0; s < 2; s++) {
        const e = E[s], j = LG(s);
        if (e) {
          const fd = S3(e.Y), fq = qm(frm(fd, crs(fd, S3(e.U))), BI.ft[s]), T = S3(e.an); an[s] = lrp(an[s], T, e.k); D[j + 2] = nl(D[j + 2], fq, e.k); D[j + 3] = nl(D[j + 3], fq, e.k);
          const ex = T[0] - hp[s][0], ez = T[2] - hp[s][2], l = Math.hypot(ex, ez) || 1, dy = Math.max(0.1, hp[s][1] - 0.2 * S - T[1]), mx = Math.sqrt(Math.max(0.04, (0.985 * R) ** 2 - dy * dy)), o = clamp(l - mx, 0, 0.26) * e.ke; suril[0] += (ex / l) * o; suril[1] += (ez / l) * o;
        }
        if (x && x.vis && !x.qolda) { const C = add(S3(x.vis), UPV, TR), d = itar(z, s, an[s], D[j + 2], C, S, 1, dt, yangi, e ? 0.012 * ss((e.k - 0.6) / 0.35) : 0); an[s] = add(an[s], d); }
      }
      // ko'krak yoki son bilan to'xtatganda tana to'pdan orqaga chekinadi: to'p gavda ichiga kirmaydi
      if (x && x.vis && !x.qolda && !v.dvm && z.Pn && z.kn && !yangi && v.D < 0.05 && v.S < 0.05) {
        const Tn = (v.tl || []).find((e) => e.tan && !e.ok && e.tc - now < 0.12), Cs = [add(S3(x.vis), UPV, TR)]; if (Tn) Cs.push(add(S3([Tn.C[0], Tn.C[1], Tn.C[2]]), [-(v.vy) * (Tn.tc - now), 0, v.vx * (Tn.tc - now)])); let eng = 0, yo = null; const od = z.tn || (z.tn = { x: 0, z: 0 });
        for (const C of Cs) if (C[1] > 0.4 && Math.hypot(C[0] - p[0], C[2] - p[2]) < 0.7) for (const [a, b, r] of [[p, add(p, sub(z.Pn[NK], z.Pn[0])), 0.15], [hp[0], add(hp[0], z.kn[0]), 0.08], [hp[1], add(hp[1], z.kn[1]), 0.08]]) { const u = sub(b, a), k = clamp(dot(sub(C, a), u) / dot(u, u), 0, 1), n = sub(add(a, u, k), C), g = Math.hypot(n[0], n[2]) || 1e-3, R0 = TR + r * S - 0.01, h = Math.sqrt(Math.max(0, R0 * R0 - n[1] * n[1])) - g; if (h > eng) { eng = h; yo = [n[0] / g, n[2] / g]; } }
        { const h = yo ? Math.min(eng + 0.01, 0.22) : 0; pr(od, 'x', yo ? yo[0] * h : 0, h ? 42 : 12, dt); pr(od, 'z', yo ? yo[1] * h : 0, h ? 42 : 12, dt); }
      } else z.tn = null;
      if (yangi) { z.sx = suril[0]; z.sz = suril[1]; z.sx_ = z.sz_ = 0; } else { pr(z, 'sx', suril[0], 22, dt); pr(z, 'sz', suril[1], 22, dt); } { const a = z.sx + (z.tn ? z.tn.x : 0), b = z.sz + (z.tn ? z.tn.z : 0); p[0] += a; p[2] += b; for (const h of hp) { h[0] += a; h[2] += b; } }
      // tos ikkala oyoq yetadigan balandlikda
      for (let s = 0; s < 2; s++) { const st = z.oy[s].st || (wL > 0.5 && s === C.qs && Math.abs(C.tau) < 0.05), m = R * (st ? 0.992 : 1.01), ex = an[s][0] - hp[s][0], ez = an[s][2] - hp[s][2], t = an[s][1] + Math.sqrt(Math.max(0.05, m * m - ex * ex - ez * ez)); if (st) need = Math.max(need, hp[s][1] - t); if (E[s] && E[s].ke > 0.01) { const T = S3(E[s].an), a = Math.hypot(T[0] - hp[s][0], T[2] - hp[s][2]); need = Math.max(need, (hp[s][1] - T[1] - Math.sqrt(Math.max(0.05, (0.988 * R) ** 2 - a * a))) * E[s].ke); } }
      if (yangi) z.dr = need; else pr(z, 'dr', clamp(need, 0, 0.34), need > z.dr ? 22 : 14, dt); p[1] -= z.dr; for (const h of hp) h[1] -= z.dr;
      const kn = []; for (let s = 0; s < 2; s++) { const j = LG(s), e = sub(an[s], hp[s]), [k, a] = ikki(hp[s], an[s], L1 * S, L2 * S, crs(hx[s], nrm(e))), n = nrm(crs(nrm(e), crs(hx[s], nrm(e)))); D[j] = qm(frm(sub(k, hp[s]), n), BI.th[s]); D[j + 1] = qm(frm(sub(a, k), n), BI.ca[s]); kn.push(k); an[s] = a; }
      // oxirgi tekshiruv: oyoq uzunligi yetmay qolgan bo'lsa ham kaft va boldir to'pning ichidan o'tmaydi
      if (x && x.vis && !x.qolda && !yangi) {
        const C = add(S3(x.vis), UPV, TR), bi = z.bi || (z.bi = [[0, 0, 0], [0, 0, 0]]);
        for (let s = 0; s < 2; s++) {
          const j = LG(s), q = D[j + 2], y = E[s] ? 0.012 * ss((E[s].k - 0.6) / 0.35) : 0.004; let to = [0, 0, 0], on = false;
          if (Math.abs(an[s][0] - C[0]) < 0.6 && Math.abs(an[s][2] - C[2]) < 0.6) for (let n = 0; n < 2; n++) {
            const A = add(an[s], to), h = add(A, qv(q, [FD[s][0] * -0.03, -0.068, FD[s][2] * -0.03]), S), t = add(A, qv(q, [FD[s][0] * 0.18, -0.07, FD[s][2] * 0.18]), S);
            for (const [b0, e0, r, l0, l1] of [[h, t, 0.043, 0, 1], [A, add(kn[s], to, 0.5), 0.05, 0.05, 0.8]]) { const u = sub(e0, b0), k = clamp(dot(sub(C, b0), u) / dot(u, u), l0, l1), m = sub(add(b0, u, k), C); if (r > 0.045 || m[1] < 0) m[1] = r > 0.045 ? 0 : Math.max(0, m[1]); const dy = add(b0, u, k)[1] - C[1], l = Math.hypot(m[0], m[2], dy), d = TR + r * S - y - l; if (d > 0) { on = true; const g = len(m) || 1e-3; to = add(to, m, Math.min(0.2, d / (1 - (r > 0.045 ? k * 0.5 : 0))) / g); } }
          }
          { const e = sub(to, bi[s]), l = len(e), m = (on ? 14 : 2) * dt; bi[s] = l > m ? add(bi[s], e, m / l) : to; } if (len(bi[s]) < 0.002) continue;
          const T = add(an[s], bi[s]), f = nrm(sub(T, hp[s])), [k2, a] = ikki(hp[s], T, L1 * S, L2 * S, crs(hx[s], f)), n2 = nrm(crs(f, crs(hx[s], f))); D[j] = qm(frm(sub(k2, hp[s]), n2), BI.th[s]); D[j + 1] = qm(frm(sub(a, k2), n2), BI.ca[s]); kn[s] = k2; an[s] = a;
        }
      }
      z.kn = [0, 1].map((s) => sub(kn[s], hp[s]));
      // bir kadrda suyak haddan ortiq burilmaydi
      if (z.old && !yangi) for (let i = 0; i < 14; i++) { const lim = 0.02 + 26 * dt, a = ang(z.old[i], D[i]); if (a > lim) D[i] = nl(z.old[i], D[i], lim / a); } z.old = D.slice();
      const P = fk(D, p, S); // qo'l aniq joyga borishi kerak bo'lsa (tizzaga, belga, boshga) shu yerga yetkaziladi
      for (let s = 0; s < 2; s++) { const w = (o.arms[s].gr || 0) * (1 - (B ? wB : 0) * arm[s]) * (1 - wC); if (w < 0.01) continue; const k = AR(s), h0 = P[k + 1], bo = o.arms[s].bo, qj = bo ? lrp(A.qo[s], add(P[HD], qv(D[HD], [bo.o[0], bo.o[1], -bo.o[2]]), S), bo.k) : A.qo[s], T0 = lrp(P[k + 3], qj, w), [el, ha] = ikki(h0, T0, U1 * S, U2 * S, sub(P[k + 2], lrp(h0, P[k + 3], 0.5))), u = nrm(sub(el, h0)), f = nrm(sub(ha, el)), c = crs(u, f), n = len(c) > 0.05 ? nrm(c) : qv(D[k + 1], EX[s]); D[k + 1] = qm(frm(u, n), BI.ua[s]); D[k + 2] = qm(frm(f, n), BI.fa[s]); D[k + 3] = qm(D[k + 2], KFT[s]); P[k + 2] = el; P[k + 3] = ha; }
      for (let s = 0; s < 2; s++) { const f = o.arms[s].kf, k = AR(s); if (f && f.k > 0.01) D[k + 3] = nl(D[k + 3], f.b ? qm(D[HD], kaft(s, [f.d[0], f.d[1], -f.d[2]], [f.m[0], f.m[1], -f.m[2]])) : kaft(s, S3(f.d), S3(f.m)), ss(f.k) * (1 - wC)); }
      if (!yangi) for (let s = 0; s < 2; s++) { const k = AR(s); let u = false; for (const i of [k + 1, k + 2, k + 3]) { const o1 = z.qol && z.qol[i], lim = 0.03 + 30 * dt; if (o1) { const a = ang(o1, D[i]); if (a > lim) { D[i] = nl(o1, D[i], lim / a); u = true; } } } if (u) { P[k + 2] = add(P[k + 1], qv(D[k + 1], sub(BP[k + 2], BP[k + 1])), S); P[k + 3] = add(P[k + 2], qv(D[k + 2], sub(BP[k + 3], BP[k + 2])), S); } }
      z.qol = D.slice();
      // panja, ko'z va og'iz
      for (let s = 0; s < 2; s++) { const cu = o.arms[s].cu, w = B ? wB * arm[s] : 0, to = mix(cu === undefined ? 0.95 : cu < 0 ? 1 + 1.7 * cu : 1 + 0.9 * cu, 1 + 0.95 * ss((sp - 1.2) / 2), w); z.qi[s] += (to - z.qi[s]) * (1 - Math.exp(-dt * 9)); }
      const bl = (now + 0.6 * Math.sin(now * 0.37)) % 3.7, qov = bl < 0.16 ? Math.sin((PI * bl) / 0.16) : 0; z.jag += ((sp > 4.6 || (x && x.quvonch) ? 0.125 : tau < 0.3 ? 0.09 : 0.012) - z.jag) * (1 - Math.exp(-dt * 6));
      if (x && x.vis) { const d = qv(qi(D[HD]), nrm(sub(S3(x.vis), P[HD]))), a = clamp(Math.atan2(d[0], -d[2]), -0.5, 0.5), b = clamp(Math.asin(clamp(d[1], -1, 1)), -0.42, 0.3), k = 1 - Math.exp(-dt * 16), on = d[2] < 0.2 ? 1 : 0; z.ko[0] += (a * on - z.ko[0]) * k; z.ko[1] += (b * on - z.ko[1]) * k; }
      bones(O, D, P, S, z.qi, { qov: Math.max(qov, clamp(-z.ko[1] * 0.9, 0, 0.35)), jag: z.jag, koz: qm(qy(-z.ko[0]), qax(RX, z.ko[1])) });
      for (const m of O.mat) m.userData.u.uV.value += (clamp(sp / 5, 0.05, 1.1) - m.userData.u.uV.value) * 0.12;
      // soyalar, kamera va sheriklar uchun haqiqiy joylar qaytariladi
      for (let s = 0; s < 2; s++) { const l = o.legs[s], a = o.arms[s], j = LG(s), k = AR(s); l.hip = G3(hp[s]); l.kn = G3(kn[s]); l.an = G3(an[s]); l.toe = G3(add(an[s], qv(D[j + 2], [FD[s][0] * 0.18, -0.07, FD[s][2] * 0.18]), S)); l.heel = G3(add(an[s], qv(D[j + 2], [FD[s][0] * -0.05, -0.08, FD[s][2] * -0.05]), S)); a.sho = G3(P[k + 1]); a.el = G3(P[k + 2]); a.ha = G3(P[k + 3]); }
      o.P = G3(p); o.Q = G3(P[NK]); o.H = G3(add(P[HD], qv(D[HD], [0, 0.09, -0.02]), S)); z.D = D; z.Pn = P; z.wB = wB; z.wC = wC; z.kap = B ? 1 : 0; z.wM = Mx ? wM * wB : 0; z.nom = Mx ? Mx.nom : '';
    }
    return { O, z, update, get tayyor() { return O.tayyor; }, mesh: O.mesh };
  }

  window.Odam = { X, MM, KL, ZR, ZT, YR, BP, BPA, PA, TN, NT, NB, olish, yurish, warp, kozgu, NAT, BI, BUR, KFT, HX, EX, FD, SOLE, AH, BL, L1, L2, U1, U2, PEL, SP1, SP2, CH, NK, HD, AR, LG, tana, bones, fk, manbaA, manbaB, manbaC, odam, fn: { ss, mix, frac, wrap, add, sub, dot, crs, len, nrm, lrp, qm, qi, qv, qn, nl, qax, qy, qft, ang, frm, bayt, i16, ID } };
})();
