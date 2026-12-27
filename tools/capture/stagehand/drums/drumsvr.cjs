// The headset's side of Stagehand playing air drums, in Meta's pretend Quest 3 (see ../piano/README.md): pictures only.
//   STAGEHAND=clone PARTS=drumpart.json TITLE=.. ARTIST=.. OUT=dir node drumsvr.cjs 58.3 [..seconds]
// Run it in a work folder outside the repository, with xr.js and studio.glts in it. PARTS comes from highway.cjs (PARTOUT=...).
const fs=require('fs'),path=require('path'),os=require('os');
const ROOT=process.env.STAGEHAND||'../stagehand';
const { Companion, nowMs }=require(ROOT+'/src/main/services/companion'); const { Settings }=require(ROOT+'/src/main/services/settings');
const { chromium }=require(process.env.PW||'playwright');
const PART=JSON.parse(fs.readFileSync(process.env.PARTS||'drumpart.json')); const times=process.argv.slice(2).map(Number);
const W=+process.env.W||1600, H=+process.env.H||1000, OUT=process.env.OUT||'out', LENGTH=199; fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hs-')); const settings=new Settings(path.join(dir,'settings.json')); await settings.load(); settings.set({companion:{port:0}});
  const songs=[{id:'s1',title:process.env.TITLE,artist:process.env.ARTIST,arrangements:[{type:'lead'}],length:LENGTH}];
  const c=new Companion({dir:path.join(dir,'Quest'),settings,library:{songs:()=>songs,get:id=>songs.find(s=>s.id===id)},staticDir:ROOT+'/src/companion',rendererDir:ROOT+'/src/renderer',pcName:'STAGE-PC'}); await c.setOn(true);
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,bypassCSP:true,viewport:{width:W,height:H},deviceScaleFactor:1}); const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('page error:',e.message.slice(0,300))); page.on('console',m=>m.type()==='error'&&console.log('console:',m.text().slice(0,300)));
  await page.route('**/__x/*',r=>{const f=path.resolve(path.basename(new URL(r.request().url()).pathname));r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':'text/plain'})});
  // (Stagehand 4.66.1 reads `stuck` before it's set when a controller is there, which stops every headset frame:
  //  the served copy leaves that test out, so the headset draws. The floating tool bar is left out of the film.)
  await page.route('**/vr.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(ROOT+'/src/companion/vr.js','utf8').replace('live && !stuck && !back.quiet','live && !back.quiet').replace('base.add(belt);',"base.add(belt); Object.defineProperty(belt,'visible',{get:()=>false,set:()=>{}});").replace('scene.add(piano.root);','scene.add(piano.root); window.__close=()=>closeMenu(); window.__room=(on)=>setPassthrough(on); window.__in={scene,camera,piano,renderer,venue,THREE,screen};')}));
  await page.addInitScript(()=>{ delete window.XRWebGLBinding; delete window.XRMediaBinding;
    const rn=performance.now.bind(performance),rr=window.requestAnimationFrame.bind(window),rc=window.cancelAnimationFrame.bind(window);
    const C=window.__clock={on:false,now:0,q:new Map(),id:1e9,rr,rn};
    performance.now=()=>C.on?C.now:rn();
    window.requestAnimationFrame=f=>C.on?(C.q.set(++C.id,f),C.id):rr(t=>C.on?C.q.set(++C.id,f):f(t));
    window.cancelAnimationFrame=i=>{C.q.delete(i)||rc(i)};
  });
  await page.goto(`https://127.0.0.1:${c.port}/`); await page.waitForSelector('#pair:not([hidden])');
  for(const d of c.code) await page.locator(`#pad button:text-is("${d}")`).click();
  await page.waitForSelector('#home:not([hidden])');
  c.pushState({song:songs[0],pos:0,playing:false,speed:1,at:nowMs()});
  c.pushChart({song:'s1',aside:true,drums:PART,lyrics:[]});
  await page.evaluate(async()=>{ await import('/__x/xr.js'); const {d,sem}=window.__xr; sem.addEnvironment('studio','/__x/studio.glts'); await sem.loadDefaultEnvironment('studio'); d.ipd=0; d.fovy=+(new URLSearchParams(location.search).get('f')||1.12); d.controlMode=undefined; });
  await page.waitForTimeout(1500);
  await page.evaluate(async m=>{ const b=document.querySelector(m==='vr'?'#topVr':'#topAr'); b.hidden=false; b.click(); },process.env.MODE||'ar');
  await page.waitForTimeout(5000);
  await page.evaluate(()=>{ const C=window.__clock, k=window.__companion.clock; k.add=()=>{}; k.offset=0; C.now=C.rn()+50; C.on=true; });
  await page.waitForTimeout(400);
  const FROM=times[0]-4;
  const base=await page.evaluate(()=>{ window.__c0=window.__clock.now+4500; return performance.timeOrigin+window.__c0; });
  c.pushState({song:songs[0],pos:FROM,playing:true,speed:1,at:base}); await page.waitForTimeout(300);
  await page.evaluate(({PART,FROM,cam})=>{ let k=PART.notes.findIndex(n=>n[0]>=FROM); const IDS=['crash','hat','snare','tom1','tom2','floor','ride','kick'];
    window.__step=async t=>{ const C=window.__clock,s=window.__companion.stage; C.now=window.__c0+(t-FROM)*1000;
      const d=window.__xr.d, P=window.__cam||cam; d.position.set(P.x,P.y,P.z);
      const cy=Math.cos(P.yaw/2), sy=Math.sin(P.yaw/2), cx=Math.cos(P.pitch/2), sx=Math.sin(P.pitch/2); d.quaternion.set(cy*sx,sy*cx,-sy*sx,cy*cx);
      if(window.__hands) window.__hands(t);
      const q=[...C.q.values()]; C.q.clear(); for(const f of q) f(C.now);
      while(k>=0&&k<PART.notes.length&&PART.notes[k][0]<=t+.001){ const n=PART.notes[k++]; s.drumHit({p:IDS[n[1]],v:n[2],at:1e15}); } };
  },{PART,FROM,cam:JSON.parse(process.env.CAM||'{"x":0,"y":1.5,"z":0.5,"yaw":0,"pitch":-0.5}')});
  await page.addStyleTag({content:'#stageBar,.stage-bar,#stageInfo,#stageBack,#stageMenu,#stageVr,#stageAr{display:none!important}'});
  if(process.env.EVAL) await page.evaluate(process.env.EVAL);
  const step=t=>page.evaluate(t=>window.__step(t),t), drawn=()=>page.evaluate(()=>new Promise(r=>window.__clock.rr(()=>r())));
  let at=FROM-1; const st=()=>c.pushState({song:songs[0],pos:FROM,playing:true,speed:1,at:base});
  for(const u of times){ st(); for(;at<u-.001;at+=1/15) await step(at); st(); await step(u); await drawn(); await page.waitForTimeout(400); await page.screenshot({path:`${OUT}/t${u}.png`});
    console.log('shot',u,await page.evaluate(()=>{ const s=window.__companion.stage, D=s.drums; return JSON.stringify({vr:s.inVr,pass:s.passthrough,kit:D.kit,pads:[0,2,3,5,6].map(i=>D.padAt(i).map(v=>+v.toFixed(2))),dev:[window.__xr.d.position.x,window.__xr.d.position.y,window.__xr.d.position.z]}); })); }
  await browser.close(); await c.stop(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
