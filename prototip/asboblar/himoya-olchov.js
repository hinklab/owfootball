// Himoya o'lchovi: node him.js AQLPAPKA rejim boshi soni [himoya: eski|yangi]. Ikkala jamoa ham yangi hujum bilan; himoya funksiyasi yoqiladi yoki o'chiriladi
const D=process.argv[2],B0=+process.argv[3],N=+process.argv[4],hy=process.argv[5]!=='eski',siz=process.argv[6]==='siz',A=require(D+'/aql.js'),S=require(D+'/sim.js'),H=Math.hypot;
if(process.env.HIM){const q=JSON.parse(process.env.HIM);for(const k in q)(k==='ort'?A.SOZ:k in A.HIM?A.HIM:A.SOZ)[k]=q[k];};
const Q=Object.assign({},A.YANGI);if(!hy)delete Q.himoya;const E=Object.assign({},A.YANGI);delete E.himoya;const duel=process.argv[6]==='duel';
let R=A.BOSH();const X={hamla:0,urdi:0,qochdi:0,ald:0,yopT:0,yopN:0,b1:0,b2:0,n:0,qop:0,xg:0,zar:0,teg:0,his:0,golb:0,y:0,e:0,T:0,q:0,olish:0,rey:0,ot:0,on:0,oq:0,oqn:0,yo:0,yon:0,mx:[]};
for(let i=B0;i<B0+N;i++){const y=i%2,al=duel?(y?[E,Q]:[Q,E]):[Q,Q],m=S.createMatch(Object.assign({seed:(duel?1000+(i>>1):1+i),user:false,auto:true,diff:1,tabiiy:true,kocha:true,half:120,aql:al},siz?{user:true,bot:'zona',role:i%2?'hujumchi':'qanot'}:{})),h=A.hisob();let n=0,ald=null,ct=-1,cT=0;
 while(m.phase!=='end'&&n++<60000){const t0=process.hrtime.bigint();S.step(m,null);{const dt=Number(process.hrtime.bigint()-t0)/1e6;X.T+=dt;X.mx.push(dt);if(X.mx.length>4000){X.mx.sort((a,b)=>b-a);X.mx.length=400;}}X.q++;
  for(const e of m.ev){if(e.k==='hamla')X.hamla++;if(e.k==='adashdi')X.qochdi++;}m.ev.length=0;h.qadam(m);
  const b=m.b,o=b.owner>=0?m.P[b.owner]:null;if(m.phase!=='play'||!o||o.role==='dv'){ald=null;continue;}
  if(ct!==o.team){ct=o.team;cT=m.t;}const d=o.team?0:1,gx=(d?1:-1)*S.L,gd=H(gx-b.x,b.y),nx=(gx-b.x)/gd,ny=-b.y/gd;
  if(ald&&(ald.o!==o.i||m.t-ald.t>2.5)){if(ald.o===o.i){X.yopT+=2.5;X.yopN++;}ald=null;}
  const D4=m.P.filter(p=>p.team===d&&p.role!=='dv').map(p=>({p,d:H(p.x-b.x,p.y-b.y),a:((p.x-b.x)*nx+(p.y-b.y)*ny)}));
  if(!ald){const pr=m.P[m.press[d]];if(pr&&(pr.stun>.25)&&H(pr.x-b.x,pr.y-b.y)<3){ald={o:o.i,t:m.t,k:pr.i};X.ald++;}}
  else if(D4.some(q=>q.p.i!==ald.k&&q.d<2.3&&q.a>.5)){X.yopT+=m.t-ald.t;X.yopN++;ald=null;}
  {const c=m.P.filter(p=>p.team===d&&p.role!=='dv'&&(d?p.x>b.x:p.x<b.x)).length;if(m.yon[d]){X.yo+=c;X.yon++;}else if(m.t-cT>=3){X.ot+=c;X.on++;}else{X.oq+=c;X.oqn++;}}
  if(n%10===0){const s=D4.map(q=>q.d).sort((a,c)=>a-c);X.b1+=s[0];X.b2+=s[1];X.n++;if(D4.filter(q=>q.d<6.5&&q.a>.4).length>1)X.qop++;}
 }
 A.qosh(R,h.R);if(duel){X.y+=m.score[y];X.e+=m.score[1-y];}if(siz){X.teg+=m.us.touches;X.his+=m.us.goals+m.us.assists;X.golb+=m.score[0];X.rey+=m.us.rating;}X.olish+=m.st.tackles[0]+m.st.tackles[1];}
console.log(JSON.stringify({R,X,N}));
