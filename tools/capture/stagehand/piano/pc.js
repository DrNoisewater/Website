// SH_AUDIT module: the demo song on the piano in the real page. DO=parts,ghost,test,film
const fs=require('fs'); const D=__dirname+'/', OUT=process.env.OUT||D+'pc', DO=(process.env.DO||'test'), LEVEL=process.env.LEVEL||'medium', LOOK=process.env.LOOK||'both'; fs.mkdirSync(OUT,{recursive:true});
const { S }=require('./demo.js');
// what the singer reader hears on the sung part: the tune, with the little slides a voice makes
const track=()=>{ const N=3200, m=Array(N).fill(null); for(const v of S.vocals){ for(let f=Math.round(v.t*100);f<Math.round((v.t+v.d)*100)&&f<N;f++){ const u=f/100-v.t; m[f]=v.midi-(u<.05?.8*(1-u/.05):0)+.12*Math.sin(u*34)*(u>.25?1:0); } } return m; };
module.exports=async({page})=>{
  page.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
  await page.setViewportSize({width:+process.env.W||1280,height:+process.env.H||800});
  await page.addInitScript(()=>{
    const L=new Set(); const port={id:'p1',name:'Digital Piano',manufacturer:'',type:'input',state:'connected',connection:'open',open:async()=>port,close:async()=>port,addEventListener(t,f){if(t==='midimessage')L.add(f)},removeEventListener(t,f){L.delete(f)},set onmidimessage(f){port._f=f;if(f)L.add(f)},get onmidimessage(){return port._f}};
    navigator.requestMIDIAccess=async()=>({inputs:new Map([['p1',port]]),outputs:new Map(),addEventListener(){},removeEventListener(){},onstatechange:null});
    window.__midi=(a,b,c)=>{for(const f of L)f({data:new Uint8Array([a,b,c]),timeStamp:performance.now(),target:port,currentTarget:port})}; window.__midiN=()=>L.size;
    const rn=performance.now.bind(performance),rr=window.requestAnimationFrame.bind(window),rc=window.cancelAnimationFrame.bind(window); const C=window.__clock={on:false,now:0,q:new Map(),id:1e9,rr,rn};
    performance.now=()=>C.on?C.now:rn(); window.requestAnimationFrame=f=>C.on?(C.q.set(++C.id,f),C.id):rr(t=>C.on?C.q.set(++C.id,f):f(t)); window.cancelAnimationFrame=i=>{C.q.delete(i)||rc(i)};
  });
  await page.evaluate(([level,look])=>{ localStorage.setItem('stagehand.highway',JSON.stringify({syncChecked:true,venue:'festival',lyrics:true,part:'lead',showFps:false,detect:true,watch:false})); localStorage.setItem('stagehand.guide','1'); localStorage.setItem('stagehand.keys',JSON.stringify({level,look,backdrop:'dark',glow:'high'})); },[LEVEL,LOOK]);
  await page.reload(); await page.waitForTimeout(2500);
  await page.evaluate(([midi,READ])=>{
    const Real=window.Worker; const M=Float32Array.from(midi,x=>x==null?NaN:x);
    class Reader extends EventTarget{ set onmessage(f){this.addEventListener('message',f)} set onerror(f){this.addEventListener('error',f)}
      postMessage(m){ if(m.calm!==undefined||m.stop)return; const say=d=>this.dead||this.dispatchEvent(new MessageEvent('message',{data:d})), K=40;
        for(let i=1;i<=K;i++)setTimeout(()=>{ const a=(i-1)/K,b=i/K; say({id:m.id,progress:b,piece:m.wantTrack?{from:a,to:b,midi:M.slice(a*M.length|0,b*M.length|0)}:undefined}); if(i===K)say({id:m.id,notes:[],line:null,by:'model',track:{t0:0,hop:.01,midi:M.slice(),clear:Float32Array.from(M,x=>isNaN(x)?0:.92)}}); },READ*i/K); }
      terminate(){this.dead=true} }
    window.Worker=function(u,o){ return /vocal-pitch/i.test(String(u))?new Reader():new Real(u,o) };
  },[track(),DO==='ghost'?16000:800]);
  await page.evaluate(async()=>{ const {api}=await import('./js/api.js'); api.singer.status=async()=>({installed:true}); document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove()); const a=await import('./js/actions.js'); a.playAs('demo-song','piano').catch(e=>console.error(e.message)); });
  const st=()=>page.evaluate(()=>{const h=document.querySelector('.highway');const k=h&&h.__hw&&h.__hw.keys;return k?{loading:k.state.loading,notes:k.state.notes.length,arr:!!k.state.arr,failed:k.state.failed,why:k.state.why,badge:document.querySelector('.pk-badge')?.textContent}:null});
  if(DO==='ghost'){ await page.addStyleTag({content:".toasts,.toast{display:none!important}"}); for(const t of [1,2,3,4,5,6,7,8,9,10,11,12]){ await page.waitForTimeout(700); await page.mouse.move(5,5); await page.screenshot({path:`${OUT}/ghost${t}.png`}); console.log(t,JSON.stringify(await st())); } process.exit(0); }
  for(let i=0;i<40;i++){ const s=await st(); if(s&&s.arr&&!s.loading){console.log(JSON.stringify(s));break} await page.waitForTimeout(500); }
  await page.waitForTimeout(1500);
  if(DO==='parts'){ const out={}; for(const lv of ['easy','medium','hard','expert']){ await page.evaluate(lv=>document.querySelector('.highway').__hw.keys.control('level',lv),lv); await page.waitForTimeout(900); out[lv]=await page.evaluate(()=>document.querySelector('.highway').__hw.keys.part()); console.log(lv,out[lv]&&out[lv].level,out[lv]&&out[lv].notes.length); } fs.writeFileSync(D+'app-parts.json',JSON.stringify(out)); process.exit(0); }
  await page.addStyleTag({content:'.pk-badge,.ptone,.pk-now,.toasts,.toast{display:none!important}'+(process.env.CSS||'')});
  await page.evaluate(async()=>{ const {engine}=await import('./js/stage.js'); engine.pause(); window.__T=-2; Object.defineProperty(engine,'position',{configurable:true,get:()=>window.__T}); Object.defineProperty(engine,'playing',{configurable:true,get:()=>true,set:()=>{}}); Object.defineProperty(engine,'speed',{configurable:true,get:()=>1,set:()=>{}});
    const C=window.__clock; C.base=C.rn()+100; C.now=C.base; C.on=true; const N=document.querySelector('.highway').__hw.keys.state.notes; const ev=[]; N.forEach((n,i)=>{const j=(((i*7919)%23)-11)/1000; ev.push([n.t+j,1,n.midi,Math.min(110,n.vel||80)],[n.t+Math.max(.06,n.d*.93)+j,0,n.midi,0])}); ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]); let k=0;
    window.__step=async t=>{ window.__T=t; C.now=C.base+(t+2)*1000; while(k<ev.length&&ev[k][0]<=t){const e=ev[k++]; window.__midi(e[1]?0x90:0x80,e[2],e[3])} const q=[...C.q.values()]; C.q.clear(); for(const f of q)f(C.now); await new Promise(r=>C.rr(()=>r())); }; });
  await page.mouse.move(640,790);
  console.log('midi listeners',await page.evaluate(()=>window.__midiN()));
  const [a,b]=(process.env.FRAMES||'0,1').split(',').map(Number), t0=Date.now();
  for(let t=-1;t<a/30-.001;t+=1/20) await page.evaluate(t=>window.__step(t),t); console.log('walked',Date.now()-t0);
  for(let f=a;f<b;f++){ await page.evaluate(t=>window.__step(t),f/30); await page.screenshot({path:`${OUT}/f${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:95}); }
  console.log('frames',b-a,Date.now()-t0,'ms'); process.exit(0);
};
