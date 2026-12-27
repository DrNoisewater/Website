// SH_AUDIT module: the demo song on the drum highway, filmed one frame at a time, every note hit.
//   W=1280 H=800 DSF=1 OUT=/tmp/d DO=test|film SH_NO_PICS=1 SH_AUDIT=.../highway.cjs node test/e2e/film-harness.js /bin/true <dir>
//   BARE=1: only the highway, filling the window. MENU=1: the drums menu open (stills). CSS=... extra styles.
//   test: AT=4,9   film: FRAMES=0,942 START=0 (30 a second)   LEVEL=expert
const fs=require('fs'),path=require('path'); const OUT=process.env.OUT||'out', DO=process.env.DO||'test', LEVEL=process.env.LEVEL||'expert', BARE=!!process.env.BARE; fs.mkdirSync(OUT,{recursive:true});
// PART=file.json {notes,by} and TITLE=part of the title: another song, from a folder loaded with SH_ONLY_FOLDER
const other=process.env.PART?JSON.parse(fs.readFileSync(process.env.PART)):null, TITLE=process.env.TITLE||'';
const part=other?other.notes:JSON.parse(fs.readFileSync(path.join(__dirname,'../../../../content/drums.json'))).map(([t,p,v])=>({t,p,v,c:1}));
module.exports=async({page})=>{
  await page.addInitScript(({part,by,id:_})=>{
    const rn=performance.now.bind(performance),rr=window.requestAnimationFrame.bind(window),rc=window.cancelAnimationFrame.bind(window); const C=window.__clock={on:false,now:0,q:new Map(),id:1e9,rr,rn};
    performance.now=()=>C.on?C.now:rn(); window.requestAnimationFrame=f=>C.on?(C.q.set(++C.id,f),C.id):rr(t=>C.on?C.q.set(++C.id,f):f(t)); window.cancelAnimationFrame=i=>{C.q.delete(i)||rc(i)};
    // a pretend electronic kit, so the app shows what a drummer sees (no computer keys on the pads)
    const pad=Object.assign(new EventTarget(),{id:'k1',name:'Alesis Nitro',manufacturer:'Alesis',state:'connected',type:'input'}); const access=Object.assign(new EventTarget(),{inputs:new Map([['k1',pad]]),outputs:new Map(),onstatechange:null}); navigator.requestMIDIAccess=async()=>access;
    // the song's drum part is already saved (content/drums.json, what the band in the sound plays)
    const P=window.stagehand.pianoparts; const list=P.list, get=P.get;
    P.list=async()=>{ const l=(window.__ids||['demo-song']).map(id=>({id,kind:'drums',rev:1})); return l; }; P.get=async(id,kind)=>kind==='drums'?{rev:1,value:{rev:1,seconds:part[part.length-1].t+2,notes:part,asked:true,...(by?{by}:{})}}:get(id,kind); P.put=async()=>true;
  },{part,by:other&&other.by});
  await page.setViewportSize({width:+process.env.W||1280,height:+process.env.H||800});
  await page.evaluate(level=>{ localStorage.setItem('stagehand.highway',JSON.stringify({syncChecked:true,venue:'festival',lyrics:true,part:'lead',showFps:false,detect:false,watch:false})); localStorage.setItem('stagehand.guide','1'); localStorage.setItem('stagehand.hwlook.v1',JSON.stringify({gfx:{preset:'ultra'}}));
    localStorage.setItem('stagehand.drumkit',JSON.stringify({level,limbs:'all',read:true,count:true,names:true,hands:false,aside:true,online:false,shift:{},offered:{}})); },LEVEL);
  await page.reload(); await page.waitForTimeout(2500);
  await page.evaluate(async(title)=>{ document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove()); const a=await import('./js/actions.js'); const {state}=await import('./js/store.js'); const s=title?[...state.songs.values()].find(x=>x.title.includes(title)):{id:'demo-song'}; window.__ids=[s.id]; a.playAs(s.id,'guitar','lead').catch(e=>console.error(e.message)); },TITLE);
  await page.waitForFunction(()=>{ const r=document.querySelector('.highway'); return r&&!r.hidden&&r.__hw.tab; },null,{timeout:60000});
  await page.waitForTimeout(1000);
  await page.evaluate(()=>{ const h=document.querySelector('.highway').__hw; h.choose({i:'drums',v:false}); });
  await page.waitForFunction(()=>{ const D=document.querySelector('.highway').__hw.drums.state; return D.part&&!D.loading; },null,{timeout:60000});
  await page.waitForTimeout(3000);
  await page.evaluate(()=>{ document.querySelectorAll('.modal-backdrop,.hw-syncbox').forEach(m=>m.remove()); });
  await page.addStyleTag({content:'.toasts,.toast{display:none!important}.highway.hw-quiet .hw-top{opacity:1!important;visibility:visible!important}'+(BARE?'.highway{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;margin:0!important;border-radius:0!important;max-width:none!important;max-height:none!important}.highway>:not(canvas){display:none!important}':'')+(process.env.CSS||'')});
  if(BARE) await page.evaluate(()=>{ let e=document.querySelector('.highway'); while(e&&e!==document.body){ for(const k of ['transform','filter','backdropFilter','contain','perspective','willChange']) e.style[k]=k==='willChange'?'auto':'none'; e.style.zIndex='auto'; e=e.parentElement; } window.dispatchEvent(new Event('resize')); });
  await page.waitForTimeout(1500);
  await page.evaluate(async()=>{ const {engine}=await import('./js/stage.js'); engine.pause(); if(engine.ctx) engine.ctx.suspend(); /* the sound underneath stays stopped: nothing may play it, move it or end the song */ engine.play=async()=>{}; engine.seek=()=>{}; { const d=engine.dispatchEvent.bind(engine); engine.dispatchEvent=e=>e.type==='ended'?true:d(e); } window.__T=-3; Object.defineProperty(engine,'position',{configurable:true,get:()=>window.__T}); Object.defineProperty(engine,'playing',{configurable:true,get:()=>true,set:()=>{}}); Object.defineProperty(engine,'speed',{configurable:true,get:()=>1,set:()=>{}});
    const H=document.querySelector('.highway').__hw, D=H.drums.state, done=new Set(); (await import('./js/drumsound.js')).drumSound.setOwn('Alesis Nitro',true);
    const C=window.__clock; C.base=C.rn()+100; C.now=C.base; C.on=true;
    window.__step=async t=>{ window.__T=t; C.now=C.base+(t+3)*1000;
      // every hit, right on its note
      for(const n of D.part.notes) if(t-D.vis<1&&n.t<=t+.001&&n.t>D.vis-.02&&!done.has(n.k)&&D.playing){ done.add(n.k); H.drums.strike({piece:n.p,vel:n.v,at:D.at+(n.t-D.vis)*1000,from:'midi',open:false,quiet:true}); }
      const q=[...C.q.values()]; C.q.clear(); for(const f of q)f(C.now); await new Promise(r=>C.rr(()=>r())); }; });
  const info=()=>page.evaluate(()=>{ const D=document.querySelector('.highway').__hw.drums.state,j=D.judge; return JSON.stringify({T:window.__T,vis:D.vis,hits:j.hits,judged:j.judged,acc:j.accuracy,streak:j.streak,extra:j.extra,notes:D.part.notes.length}); });
  if(process.env.PARTOUT){ await page.evaluate(()=>{ window.__clock.on=false; }); await page.waitForTimeout(500);
    // for drumsvr.cjs: what the PC sends the headset (companion-link.js), written to the scratch folder only
    const d=await page.evaluate(()=>{ const k=document.querySelector('.highway').__hw.drums, P=k.state.part, r=x=>Math.round(x*1000)/1000; const groove=P.bars.filter(q=>!q.empty).map(q=>[r(P.clock.at(q.b)),r(P.clock.at(q.b+q.n)),q.same?1:0,q.fill?1:0,q.left]);
      const names=['crash','hat','snare','tom1','tom2','floor','ride'], lanes=[]; if(P.use&&P.notes.length){ const last=Math.floor(P.clock.of(Math.max(P.end,P.notes[P.notes.length-1].t))/2)+1; for(let s=Math.floor(P.clock.of(0)/2);s<=last;s++) lanes.push([r(P.clock.at(s*2)),r(P.clock.at(s*2+2)),names.reduce((m,p,i)=>P.use.has(`${p}|${s}`)?m|(1<<i):m,0)]); }
      return {...k.part(),groove,lanes}; });
    fs.writeFileSync(process.env.PARTOUT,JSON.stringify(d)); console.log('part',d.notes.length,d.groove.length,d.lanes.length); process.exit(0); }
  const [a,b]=(process.env.FRAMES||'0,1').split(',').map(Number), t0=Date.now(), FPS=30, START=+process.env.START||0;
  // the clock must be ours and every note hit, at every step; anything else stops the run at once
  let prev=0; const check=async t=>{ const r=await page.evaluate(()=>{ const D=document.querySelector('.highway').__hw.drums.state,j=D.judge; return [D.vis,j.hits,j.judged,j.streak]; }); if(Math.abs(r[0]-t)>.02||r[1]!==r[2]||r[3]<prev){ console.log('BROKEN at',t,'vis',r[0],'hits',r[1],'of',r[2],'streak',r[3],'after',prev); process.exit(1); } prev=r[3]; };
  if(DO==='dry'){ for(let t=START-5;t<START+a/FPS-.001;t+=1/15) await page.evaluate(t=>window.__step(t),Math.max(-1,t)); for(let f=a;f<b;f++){ const t=START+f/FPS; await page.evaluate(t=>window.__step(t),t); await check(t); if(f%150===0)console.log('dry',f); } console.log('DRY OK',b-a,await info()); process.exit(0); }
  if(DO==='test'){ let t=Math.max(-1,START-4);
    for(const at of (process.env.AT||'8').split(',').map(Number)){ for(;t<at-.001;t+=1/15) await page.evaluate(t=>window.__step(t),t); const t1=Date.now(); await page.evaluate(t=>window.__step(t),at);
      if(process.env.MENU){ await page.evaluate(()=>{ window.__clock.on=false; document.querySelector('.hw-drums-chip').click(); }); await page.waitForTimeout(600); await page.locator('.menu >> text=Hands and feet').hover(); await page.waitForTimeout(900); }
      await page.screenshot({path:`${OUT}/t${at}.png`}); console.log('shot',at,Date.now()-t1,'ms',await info()); } process.exit(0); }
  for(let t=Math.max(-1,START+a/FPS-5);t<START+a/FPS-.001;t+=1/15) await page.evaluate(t=>window.__step(t),t); console.log('walked',Date.now()-t0);
  for(let f=a;f<b;f++){ await page.evaluate(t=>window.__step(t),START+f/FPS); await check(START+f/FPS); await page.screenshot({path:`${OUT}/f${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:95}); if(f%60===0)console.log('f',f,Date.now()-t0,await info()); }
  console.log('frames',b-a,Date.now()-t0,'ms',await info()); process.exit(0);
};
