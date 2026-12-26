// Ochilish o'lchovi: node ochilish.js <bot: zona|yangi|tasodif|tur> <rol: qanot|hujumchi>. jamoada to'p bo'lgan vaqtning necha foizida chiziq yashil; qizildan keyin yashil bo'lguncha qancha vaqt
const S=require(process.argv[4] ? require('path').resolve(process.argv[4]) : './sim.js');const [,,bot,role]=process.argv;const N=+process.argv[5]||40,diff=+process.argv[6]||0;let tot=0,gr=0,yel=0,md=0,mate=0,mg=0;const wait=[];let runs=0,win=0,run0=0,win0=0;
for(let k=0;k<N;k++){const m=S.createMatch({seed:900+k*17,auto:true,role,bot,diff});let n=0,red=0;
 while(m.phase!=='end'&&n++<60000){S.step(m,null);m.ev.length=0;const u=m.P[m.u],h=m.b.owner>=0?m.P[m.b.owner]:null;if(!h||h.team!==0||h===u||m.phase!=='play'){if(!h||h.team!==0)red=0;continue;}
  const L=S.laneToUser?S.laneToUser(m):S.lane(m,h.x,h.y,u.x,u.y,0,9),op=S.nearestOpp(m,u.x,u.y,0,true).d,g=S.isOpen?S.isOpen(m):L>0.65&&op>2.8;tot++;md+=op;if(g){gr++;if(red>0){wait.push(red);red=0;}}else{red+=0.02;if(L>0.35)yel++;}
  const moving=Math.hypot(u.vx,u.vy)>3;if(moving){runs++;if(g)win++;}else{run0++;if(g)win0++;}
  for(const q of m.P)if(q.team===0&&q!==u&&q!==h&&q.role!=='dv'){mate++;if(S.lane(m,h.x,h.y,q.x,q.y,0,9)>0.65&&S.nearestOpp(m,q.x,q.y,0,true).d>2.8)mg++;}}}
wait.sort((a,b)=>a-b);const f=(a,b)=>(100*a/Math.max(1,b)).toFixed(0)+'%';
console.log(bot.padEnd(9),role.padEnd(9),'yashil',f(gr,tot),'sariq',f(yel,tot),'raqib o\'rtacha',(md/tot).toFixed(1)+' m','| yugurganda yashil',f(win,runs),'turganda',f(win0,run0),'| sherik (AI) yashil',f(mg,mate));
