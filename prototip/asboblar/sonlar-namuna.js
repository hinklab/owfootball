// Har match o'z tasodifiy sonlari bilan: node sonlar-namuna.js SONIYA CHIQISH
const W=require('worker_threads'),os=require('os');os.setPriority(0,os.constants.priority.PRIORITY_BELOW_NORMAL);
const D={qo:[3.4,6],bo:[1.05,1.8],by:[0,1],th:[.6,1.6],tk:[.2,.5],m0:[1,2.8],mk:[.1,.4],tch:[-1,3],old:[0,.6],hqa:[.2,1.4],huz:[1,2.4],hsa:[.2,1.4],hto:[.5,2],hxa:[.3,1.4],tez:[4.4,6.2],qs:[0,.4],ald:[1,4],kx:[1,5],wq:[.8,1.8],
 zk:[.66,1.2],zmin:[.08,.16],yb:[.03,.1],yr:[1.7,2.6],orq2:[0,.09],pb:[0,.04],ort:[2,6],bbq:[.03,.13]};
if(!W.isMainThread){const A=require('../5x5/aql.js'),S=require('../5x5/sim.js');W.parentPort.on('message',({v,s})=>{for(const k in v){const o=k==='ort'?A.SOZ:k in A.HIM?A.HIM:A.SOZ;if(!(k in o))throw new Error(k);o[k]=v[k];}
 const m=S.createMatch({seed:s,user:false,auto:true,diff:1,tabiiy:true,kocha:true,half:120,aql:A.tanla('yangi')}),h=A.hisob();let n=0,hm=0;while(m.phase!=='end'&&n++<60000){S.step(m,null);for(const e of m.ev)if(e.k==='hamla')hm++;m.ev.length=0;h.qadam(m);}h.R.hm=hm;W.parentPort.postMessage({v,s,R:h.R});});return;}
const fs=require('fs'),T=+process.argv[2]*1000,F=process.argv[3],t0=Date.now(),ws=Array.from({length:4},()=>new W.Worker(__filename));let s=5000+(+process.argv[4]||0),r=s*7919%2147483647;const rnd=()=>(r=r*16807%2147483647)/2147483647;let n=0;
for(const w of ws){const g=()=>{if(Date.now()-t0>T)return w.terminate();const v={};for(const k in D)v[k]=+(D[k][0]+rnd()*(D[k][1]-D[k][0])).toFixed(3);w.postMessage({v,s:s++});};w.on('message',(q)=>{n++;fs.appendFileSync(F,JSON.stringify(q)+'\n');g();});g();}
process.on('exit',()=>console.log(n,'match'));
