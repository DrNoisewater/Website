// SH_AUDIT module: a real song on the piano in the real page (run through run.sh).
//   DO=parts  save what Stagehand writes at all four levels to PARTS (keep it outside this repository)
//   DO=test   one picture at each second of AT    DO=film  frames FRAMES (30 a second) from FROM seconds
const fs=require('fs'); const OUT=process.env.OUT||'pc', DO=process.env.DO||'test', LEVEL=process.env.LEVEL||'expert', LOOK=process.env.LOOK||'both', FROM=+process.env.FROM||44.4; fs.mkdirSync(OUT,{recursive:true});
module.exports=async({page})=>{
  page.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
  await page.addInitScript(()=>{
    const L=new Set(); const port={id:'p1',name:'Digital Piano',manufacturer:'',type:'input',state:'connected',connection:'open',open:async()=>port,close:async()=>port,addEventListener(t,f){if(t==='midimessage')L.add(f)},removeEventListener(t,f){L.delete(f)},set onmidimessage(f){port._f=f;if(f)L.add(f)},get onmidimessage(){return port._f}};
    navigator.requestMIDIAccess=async()=>({inputs:new Map([['p1',port]]),outputs:new Map(),addEventListener(){},removeEventListener(){},onstatechange:null});
    window.__midi=(a,b,c)=>{for(const f of L)f({data:new Uint8Array([a,b,c]),timeStamp:performance.now(),target:port,currentTarget:port})}; window.__midiN=()=>L.size;
    const rn=performance.now.bind(performance),rr=window.requestAnimationFrame.bind(window),rc=window.cancelAnimationFrame.bind(window); const C=window.__clock={on:false,now:0,q:new Map(),id:1e9,rr,rn};
    performance.now=()=>C.on?C.now:rn(); window.requestAnimationFrame=f=>C.on?(C.q.set(++C.id,f),C.id):rr(t=>C.on?C.q.set(++C.id,f):f(t)); window.cancelAnimationFrame=i=>{C.q.delete(i)||rc(i)};
    // the singer reader asks the desktop app for its model: here the test server hands it over
    const W=window.Worker; window.Worker=class extends W{ postMessage(m,t){ if(m&&m.modelUrl)m.modelUrl=location.origin+'/rmvpe.onnx'; return super.postMessage(m,t); } };
  });
  await page.evaluate(([level,look])=>{ localStorage.setItem('stagehand.highway',JSON.stringify({syncChecked:true,venue:'festival',lyrics:true,part:'lead',showFps:false,detect:true,watch:false})); localStorage.setItem('stagehand.guide','1'); localStorage.setItem('stagehand.keys',JSON.stringify({level,look,backdrop:'dark',glow:'high'})); },[LEVEL,LOOK]);
  await page.reload(); await page.waitForTimeout(2500);
  const song=await page.evaluate(async()=>{ const {state}=await import('./js/store.js'); document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove()); const s=[...state.songs.values()][0]; const a=await import('./js/actions.js'); a.playAs(s.id,'piano').catch(e=>console.error(e.message)); return {title:s.title,artist:s.artist,n:state.songs.size}; });
  console.log(JSON.stringify(song));
  const st=()=>page.evaluate(()=>{const h=document.querySelector('.highway');const k=h&&h.__hw&&h.__hw.keys;return k?{loading:k.state.loading,notes:k.state.notes.length,arr:!!k.state.arr,failed:k.state.failed,why:k.state.why,badge:document.querySelector('.pk-badge')?.textContent}:null});
  let s; for(let i=0;i<2400;i++){ s=await st(); if(s&&s.arr&&!s.loading)break; if(i%60===59)console.log('waiting',i+1,JSON.stringify(s)); await page.waitForTimeout(1000); }
  console.log(JSON.stringify(s));
  await page.waitForTimeout(3000);
  if(DO==='parts'){ const out={}; for(const lv of ['easy','medium','hard','expert']){ await page.evaluate(lv=>document.querySelector('.highway').__hw.keys.control('level',lv),lv); await page.waitForTimeout(1500); out[lv]=await page.evaluate(()=>document.querySelector('.highway').__hw.keys.part()); console.log(lv,out[lv].level,out[lv].notes.length,'in stretch',out[lv].notes.filter(n=>n[0]>=FROM&&n[0]<FROM+26).length); } fs.writeFileSync(process.env.PARTS,JSON.stringify(out)); process.exit(0); }
  await page.addStyleTag({content:'.pk-badge,.ptone,.pk-now,.toasts,.toast{display:none!important}'+(process.env.CSS||'')});
  await page.evaluate(async FROM=>{ const {engine}=await import('./js/stage.js'); engine.pause(); window.__T=FROM-3; Object.defineProperty(engine,'position',{configurable:true,get:()=>window.__T}); Object.defineProperty(engine,'playing',{configurable:true,get:()=>true,set:()=>{}}); Object.defineProperty(engine,'speed',{configurable:true,get:()=>1,set:()=>{}});
    const C=window.__clock; C.base=C.rn()+100; C.now=C.base; C.on=true; const N=document.querySelector('.highway').__hw.keys.state.notes; const ev=[]; N.forEach((n,i)=>{if(n.t<FROM-3)return; const j=(((i*7919)%23)-11)/1000; ev.push([n.t+j,1,n.midi,Math.min(110,n.vel||80)],[n.t+Math.max(.06,n.d*.93)+j,0,n.midi,0])}); ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]); let k=0;
    window.__step=async t=>{ window.__T=t; C.now=C.base+(t-FROM+4)*1000; while(k<ev.length&&ev[k][0]<=t){const e=ev[k++]; window.__midi(e[1]?0x90:0x80,e[2],e[3])} const q=[...C.q.values()]; C.q.clear(); for(const f of q)f(C.now); await new Promise(r=>C.rr(()=>r())); }; },FROM);
  await page.mouse.move(640,790);
  console.log('midi listeners',await page.evaluate(()=>window.__midiN()));
  let at=FROM-3; const walk=async t=>{ for(;at<t-.001;at+=1/20) await page.evaluate(t=>window.__step(t),at); };
  const shot=async f=>{ await page.screenshot({path:f,type:f.endsWith('png')?'png':'jpeg',...(f.endsWith('png')?{}:{quality:95})}); };
  if(DO==='test'){ for(const t of (process.env.AT||'50').split(',').map(Number)){ await walk(t); await page.evaluate(t=>window.__step(t),t); await shot(`${OUT}/t${t}.png`); at=t; console.log('shot',t); } process.exit(0); }
  const [a,b]=(process.env.FRAMES||'0,780').split(',').map(Number), t0=Date.now();
  await walk(FROM+a/30);
  for(let f=a;f<b;f++){ await page.evaluate(t=>window.__step(t),FROM+f/30); await shot(`${OUT}/f${String(f).padStart(4,'0')}.jpg`); if(f%90===0)console.log('f',f,Date.now()-t0); }
  console.log('frames',b-a,Date.now()-t0,'ms'); process.exit(0);
};
