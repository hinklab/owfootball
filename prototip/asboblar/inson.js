// foydalanuvchidek o'ynaydigan odam: 8 yo'nalish, kechikish, Probel/F ni taxminan bosadi. kind: w (Probel+W), ad (Probel + A/D, oxirgi tomonga chiqadi), teskari (yashil o'qqa qaraydi), yug (faqat yuguradi, buriladi), f (F fint)
module.exports=(S,m,st,kind)=>{const p=m.P[m.u],b=m.b,H=Math.hypot,inp={mx:0,my:0},DT=S.DT;const r=()=>{st.s=((st.s||(m.o.seed*77+5))*16807)%2147483647;return st.s/2147483647;};
 const Q=(a)=>{const k=Math.round(a/(Math.PI/4))*(Math.PI/4);return[Math.cos(k),Math.sin(k)];};
 if(b.owner!==m.u){st.f=0;st.t=0;const z=m.zone,dx=z.x-p.x,dy=z.y-p.y,d=H(dx,dy);if(d>.8){[inp.mx,inp.my]=Q(Math.atan2(dy,dx));inp.sprint=d>4&&p.N>30;}if(m.ctrl===1)inp.shield=true;else if(b.owner>=0&&m.t-(m.reqT||-9)>2&&S.nearestOpp(m,p.x,p.y,0,true).d>2)inp.pass=true;return inp;}
 const o=S.nearestOpp(m,p.x,p.y,0,true),q=o.p,g=Math.atan2(-p.y*.8,S.L-p.x),[fx,fy]=Q(g);
 if(p.x>10&&Math.abs(p.y)<8||st.zar>0){inp.aim={x:S.L,y:(g>0?1:-1)*1.3};if(!(st.zar>0))st.zar=.42;st.zar-=DT;inp.shoot=st.zar>.02;if(!inp.shoot)st.zar=-1;inp.mx=.7;return inp;}st.zar=0;
 if(kind==='uxla')return inp;if(kind==='ushla'){inp.shield=true;inp.mx=fx;inp.my=fy;return inp;}if(kind==='ushjim'){inp.shield=true;return inp;}
 const front=o.d<2.7&&((q.x-p.x)*fx+(q.y-p.y)*fy)/o.d>.3;
 inp.mx=fx;inp.my=fy;inp.sprint=p.N>15;
 // yaqinda raqib bo'lsa, odam 0.25 s dan keyin sezadi
 st.n=front?(st.n||0)+DT:0;
 if(!st.f&&st.n>.22+.12*r()&&!(m.t<st.kut)){st.f=1;st.t=0;st.T=.55+.5*r();st.sd=r()<.5?1:-1;st.ch=.25+.2*r();}
 if(st.f){st.t+=DT;const L=[-fy,fx];
  if(kind==='yug'){const a=g+st.sd*Math.PI/4;[inp.mx,inp.my]=Q(a);if(st.t>.7){st.f=0;st.kut=m.t+.3;}return inp;}
  if(kind==='f'){if(st.t<DT*1.5)inp.tackle=true;const a=g+st.sd*Math.PI/4;[inp.mx,inp.my]=Q(a);if(st.t>.8){st.f=0;st.kut=m.t+.8;}return inp;}
  if(kind==='pas'){const M=m.P.filter(e=>e.team===0&&e!==p&&e.role!=='dv').sort((a,c)=>S.nearestOpp(m,c.x,c.y,0,true).d-S.nearestOpp(m,a.x,a.y,0,true).d)[0];if(st.t<DT*1.5){inp.pass=true;inp.aim={x:M.x,y:M.y};}if(st.t>.6){st.f=0;}return inp;}
  // wk: Probel+W, raqib og'ganini ko'rgach (0.3 s kech) qo'yib yuboradi; tur: to'xtaydi, keyin W
  if(st.f===1&&(kind==='wk'||kind==='tur'||kind==='turk')){const G=Math.abs(q.og);st.gg=st.gg||[];st.gg.push(G);if(st.gg.length>15)st.gg.shift();const T=kind==='tur'?st.T:2.2;
   if(st.t<T&&!(kind!=='tur'&&st.t>.35&&st.gg[0]>.36)){inp.sprint=false;if(kind==='wk')inp.shield=true;else inp.mx=inp.my=0;return inp;}
   if(st.t<T){st.T=st.t;}st.gg=[];st.f=2;st.t=0;}
  if(st.f===2){inp.sprint=true;if(st.t>1.0){st.f=0;st.kut=m.t+.35;}return inp;}
  if(st.t<st.T){inp.shield=true;inp.sprint=false;if(kind==='w')return inp;
   const k=Math.floor(st.t/st.ch)%2?-st.sd:st.sd;st.l=k;if(kind==='teskari'){ // bir tomonga suradi, yashil o'q ko'ringach (0.25 s kech) teskarisiga
     inp.mx=L[0]*st.sd;inp.my=L[1]*st.sd;const G=q.ox*L[0]+q.oy*L[1];st.og=st.og||[];st.og.push(G);if(st.og.length>12)st.og.shift();if(Math.abs(st.og[0])>.36){st.l=-Math.sign(st.og[0]);st.T=st.t;st.og=[];}else st.l=-st.sd;return inp;}
   inp.mx=L[0]*k;inp.my=L[1]*k;return inp;}
  // Probel qo'yib yuborildi
  if(kind==='w'){inp.sprint=true;}else{const s=st.l||st.sd,v=[fx+L[0]*s,fy+L[1]*s],n=H(...v);inp.mx=v[0]/n;inp.my=v[1]/n;inp.sprint=true;}
  if(st.t>st.T+.45){st.f=0;st.kut=m.t+.35;}return inp;}
 return inp;};
