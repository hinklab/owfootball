// Telefon ekrani, chizish GPU marta sekin: grafika o'zi yengillashadimi (hozir yengillashmaydi, docs/3, "Telefonda qotish")
// Kuchsiz videokarta taqlidi: sahna har kadrda K marta chiziladi
const K=+(process.env.GPU||5);
module.exports=async(c)=>{const {ev,send,sleep,url}=c;
 await send('Emulation.setDeviceMetricsOverride',{width:412,height:915,deviceScaleFactor:2.625,mobile:true});await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await send('Page.navigate',{url});for(let i=0;i<100;i++){await sleep(200);if(await ev('!!window.OWF&&!!OWF.sahna')===true)break;}
 await send('Emulation.setCPUThrottlingRate',{rate:1});
 console.log(await ev(`(async()=>{const s=OWF.sahna,f=s.post.render.bind(s.post),g=s.r.getContext(),px=new Uint8Array(4);s.post.render=(a,b)=>{for(let i=0;i<${K};i++)f(a,b);s.r.setRenderTarget(null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);};const o=[];let n=0,a=performance.now(),t0=a;await new Promise(r=>{const h=()=>{n++;const b=performance.now();if(b-a>3000){o.push(((b-t0)/1000).toFixed(0)+'s: '+(n*1000/(b-a)).toFixed(1)+' FPS, daraja '+s.level+' ('+s.r.domElement.width+'x'+s.r.domElement.height+')');n=0;a=b;}if(b-t0>24000)r();else requestAnimationFrame(h);};requestAnimationFrame(h);});return 'GPU x${K} sekin\\n'+o.join('\\n');})()`));
};
