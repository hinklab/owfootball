// Telefon ekrani, protsessor CPU marta sekin: ochilishdagi uzun ishlar va kadr narxi
// Telefon sharoiti: ekran 412x915, zichlik 2,625, sensor, protsessor CPU marta sekin
const CPU=+(process.env.CPU||4);
module.exports=async(c)=>{const {ev,send,sleep,shot,url}=c;
 await send('Emulation.setDeviceMetricsOverride',{width:412,height:915,deviceScaleFactor:2.625,mobile:true});await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 6a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36'});
 await send('Emulation.setCPUThrottlingRate',{rate:CPU});
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__u=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())__u.push([Math.round(e.startTime),Math.round(e.duration)]);}).observe({type:'longtask',buffered:true});}catch(e){}`});
 const t=Date.now();await send('Page.navigate',{url});for(let i=0;i<200;i++){await sleep(200);if(await ev('!!window.OWF&&!!OWF.sahna')===true)break;}console.log('CPU x'+CPU,'ochildi',((Date.now()-t)/1000).toFixed(1)+' s');await sleep(6000);
 console.log('uzun ishlar (boshi, davomi ms):',await ev(`JSON.stringify(__u.filter(q=>q[1]>150).slice(0,14))+' jami '+__u.reduce((a,q)=>a+q[1],0)+' ms'`));
 console.log('sensor',await ev(`matchMedia('(pointer: coarse)').matches+' fine '+matchMedia('(any-pointer: fine)').matches`));
 const kadr=async(nom)=>console.log(nom,await ev(`(async()=>{const T=[];let a=performance.now();await new Promise(r=>{const f=()=>{const b=performance.now();T.push(b-a);a=b;if(T.length<40&&T.reduce((x,y)=>x+y,0)<7000)requestAnimationFrame(f);else r();};requestAnimationFrame(f);});T.shift();T.sort((x,y)=>x-y);const s=OWF.sahna;return 'kadr '+(T.reduce((x,y)=>x+y,0)/T.length).toFixed(0)+' ms (o\\'rta '+T[T.length>>1].toFixed(0)+', eng yomon '+T[T.length-1].toFixed(0)+'), daraja '+s.level+', tasvir '+s.r.domElement.width+'x'+s.r.domElement.height;})()`));
 await kadr('menyu, 6 s:');
 console.log('sahna',await ev(`(()=>{const s=OWF.sahna,r=s.r,i=r.info;i.autoReset=false;i.reset();s.post.render(s.scene,s.camera);const q={chizish:i.render.calls,uchburchak:i.render.triangles,geometriya:i.memory.geometries,tekstura:i.memory.textures,shader:i.programs.length};i.autoReset=true;let px=0;s.scene.traverse(o=>{});const g=r.getContext(),d=g.getExtension('WEBGL_debug_renderer_info');q.gpu=d&&g.getParameter(d.UNMASKED_RENDERER_WEBGL);q.xotira=performance.memory&&Math.round(performance.memory.usedJSHeapSize/1e6)+' MB';return JSON.stringify(q);})()`));
 await send('Emulation.setCPUThrottlingRate',{rate:1});
 console.log('bitta kadr narxi (protsessor to\'liq tezlikda, GTX 750 Ti):',await ev(`(async()=>{const s=OWF.sahna,r=s.r,g=r.getContext(),px=new Uint8Array(4),o=[];const w=s.r.domElement.width,h=s.r.domElement.height;const olch=(n)=>{const f=()=>{s.post.render(s.scene,s.camera);r.setRenderTarget(null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);};for(let i=0;i<4;i++)f();const a=performance.now();for(let i=0;i<20;i++)f();o.push(n+' '+((performance.now()-a)/20).toFixed(1)+' ms');};
  olch('hozirgi');r.shadowMap.autoUpdate=false;olch('soyasiz');const on=s.post.on;s.post.on=false;olch('soyasiz+effektsiz');s.post.on=on;const V=[];s.scene.traverse(q=>{if(q.isSkinnedMesh&&q.visible){V.push(q);q.visible=false;}});olch('soyasiz+odamsiz('+V.length+')');V.forEach(q=>q.visible=true);r.shadowMap.autoUpdate=true;return o.join(', ');})()`));
 await shot('tel_menyu'+CPU);
};
