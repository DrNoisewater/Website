// SH_AUDIT module: the demo song on the guitar highway, filmed one frame at a time.
//   W=960 H=660 DSF=2 OUT=/tmp/g DO=test|film SH_AUDIT=guitar.js node test/e2e/film-harness.js /bin/true <dir>
const fs=require('fs'); const OUT=process.env.OUT||'out', DO=process.env.DO||'test'; fs.mkdirSync(OUT,{recursive:true});
module.exports=async({page})=>{
  await page.addInitScript(()=>{
    const rn=performance.now.bind(performance),rr=window.requestAnimationFrame.bind(window),rc=window.cancelAnimationFrame.bind(window); const C=window.__clock={on:false,now:0,q:new Map(),id:1e9,rr,rn};
    performance.now=()=>C.on?C.now:rn(); window.requestAnimationFrame=f=>C.on?(C.q.set(++C.id,f),C.id):rr(t=>C.on?C.q.set(++C.id,f):f(t)); window.cancelAnimationFrame=i=>{C.q.delete(i)||rc(i)};
  });
  await page.evaluate(()=>{ localStorage.setItem('stagehand.highway',JSON.stringify({syncChecked:true,venue:'festival',lyrics:false,part:'lead',showFps:false,detect:true,watch:false})); localStorage.setItem('stagehand.guide','1'); localStorage.setItem('stagehand.hwlook.v1',JSON.stringify({gfx:{preset:'ultra'}})); });
  await page.reload(); await page.waitForTimeout(2500);
  // every note is played and counts
  await page.evaluate(async()=>{ const {Judge}=await import('./js/detect.js'); Judge.prototype.push=function(){};
    Judge.prototype._judge=function(t){ const T=this.targets; while(this.next<T.length&&T[this.next].t+.04<t){ const g=T[this.next], i=this.next++; if(g.linked){const p=this.state.get(g.parent); if(p)this.state.set(g.id,{...p,linked:true}); continue;} if(this.state.has(g.id))continue;
      this.state.set(g.id,{result:'hit',at:t,cents:3,offset:((i*7)%21)-10}); this.judged++; this.hits++; this.streak++; this.best=Math.max(this.best,this.streak); this.events.push({id:g.id,hit:true}); } };
    document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove()); const a=await import('./js/actions.js'); a.playAs('demo-song','guitar','lead').catch(e=>console.error(e.message)); });
  await page.waitForTimeout(5000);
  await page.evaluate(()=>{ document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove()); });
  await page.screenshot({path:`${OUT}/page.png`});
  console.log(await page.evaluate(()=>{ const h=document.querySelector('.highway'); return JSON.stringify({h:h&&h.getBoundingClientRect(), cv:[...document.querySelectorAll('.highway canvas')].map(c=>c.className+':'+c.width+'x'+c.height), kids:h&&[...h.children].map(c=>c.className)}); }));
  if(DO==='probe') process.exit(0);
  // only the highway, filling the screen
  await page.addStyleTag({content:'.highway{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;margin:0!important;border-radius:0!important;max-width:none!important;max-height:none!important}.highway>:not(canvas){display:none!important}.toasts,.toast{display:none!important}'+(process.env.CSS||'')});
  await page.evaluate(()=>{ let e=document.querySelector('.highway'); while(e&&e!==document.body){ e.style.transform='none'; e.style.filter='none'; e.style.backdropFilter='none'; e.style.contain='none'; e.style.perspective='none'; e.style.zIndex='auto'; e.style.willChange='auto'; e=e.parentElement; } window.dispatchEvent(new Event('resize')); });
  await page.waitForTimeout(1500);
  await page.evaluate(async()=>{ const {engine}=await import('./js/stage.js'); engine.pause(); window.__T=-3; Object.defineProperty(engine,'position',{configurable:true,get:()=>window.__T}); Object.defineProperty(engine,'playing',{configurable:true,get:()=>true,set:()=>{}}); Object.defineProperty(engine,'speed',{configurable:true,get:()=>1,set:()=>{}});
    const C=window.__clock; C.base=C.rn()+100; C.now=C.base; C.on=true;
    window.__step=async t=>{ window.__T=t; C.now=C.base+(t+3)*1000; const q=[...C.q.values()]; C.q.clear(); for(const f of q)f(C.now); await new Promise(r=>C.rr(()=>r())); }; });
  const [a,b]=(process.env.FRAMES||'0,1').split(',').map(Number), t0=Date.now(), FPS=+process.env.FPS||30, START=+process.env.START||8;
  if(DO==='test'){ for(const at of (process.env.AT||'8').split(',').map(Number)){ for(let t=at-1.5;t<at-.001;t+=1/15) await page.evaluate(t=>window.__step(t),t); const t1=Date.now(); await page.evaluate(t=>window.__step(t),at); await page.screenshot({path:`${OUT}/t${at}.png`}); console.log('shot',at,Date.now()-t1,'ms'); } process.exit(0); }
  for(let t=Math.max(0,START-4);t<START+a/FPS-.001;t+=1/15) await page.evaluate(t=>window.__step(t),t); console.log('walked',Date.now()-t0);
  for(let f=a;f<b;f++){ await page.evaluate(t=>window.__step(t),START+f/FPS); await page.screenshot({path:`${OUT}/f${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:95}); if(f%30===0)console.log('f',f,Date.now()-t0); }
  console.log('frames',b-a,Date.now()-t0,'ms'); process.exit(0);
};
