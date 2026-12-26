const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
// Sahifani ko'rinmas Edge da sinaydi: node brauzer.js SKRIPT.js SAHIFA_MANZILI. Rasmlar rasm/ papkasiga tushadi. 85 soniyada o'zi yopiladi
const SP=__dirname;fs.mkdirSync(path.join(SP,'rasm'),{recursive:true});const prof=fs.mkdtempSync(path.join(os.tmpdir(),'owf-'));
const exe='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const br=spawn(exe,['--headless=new','--remote-debugging-port=0','--user-data-dir='+prof,'--no-first-run','--mute-audio','--window-size=1920,1080','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const kill=setTimeout(()=>{console.log('VAQT TUGADI');br.kill();process.exit(1);},85000);
(async()=>{let port;for(let i=0;i<60;i++){try{port=fs.readFileSync(path.join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch(e){await sleep(250);}}
 const list=await (await fetch(`http://127.0.0.1:${port}/json`)).json();const ws=new WebSocket(list.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const wait={},errs=[];ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&wait[d.id]){wait[d.id](d);delete wait[d.id];}if(d.method==='Runtime.exceptionThrown')errs.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);};
 const send=(method,params={})=>new Promise(r=>{const i=++id;wait[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
 const ev=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true,userGesture:false});if(r.result.exceptionDetails)return 'XATO '+(r.result.exceptionDetails.exception?.description||'');return r.result.result.value;};
 const shot=async(n)=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(SP,'rasm',n+'.png'),Buffer.from(r.result.data,'base64'));};
 const size=(w,h)=>send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
 const mouse=async(x,y,b='left',n=1)=>{await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:b,buttons:b==='left'?1:2,clickCount:n});await sleep(60);await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:b,buttons:0,clickCount:n});};
 const click=async(sel)=>{const p=await ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);await mouse(p[0],p[1]);return p;};
 const K=async(code,down)=>send('Input.dispatchKeyEvent',{type:down?'rawKeyDown':'keyUp',code,key:code.replace('Key','').toLowerCase(),windowsVirtualKeyCode:code==='Escape'?27:code==='Enter'?13:({Tab:9,Space:32,ShiftLeft:16})[code]||code.charCodeAt(3)});
 await send('Page.enable');await send('Runtime.enable');
 try{await require(path.resolve(process.argv[2]))({ev,shot,size,mouse,click,K,send,sleep,errs,url:process.argv[3]});}catch(e){console.log('SKRIPT XATOSI',e);}
 console.log('sahifa xatolari:',errs.length?errs:'yo\'q');clearTimeout(kill);await send('Browser.close');await sleep(700);br.kill();try{fs.rmSync(prof,{recursive:true,force:true});}catch(e){}process.exit(0);})();
