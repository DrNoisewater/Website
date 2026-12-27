// Stagehand's headset view, "up on stage" (its own drawn piano), in a pretend Quest 3, one frame at a time.
//   STAGEHAND=clone PARTS=parts.json TITLE=.. ARTIST=.. XRJS=xr.js W=1080 H=1600 OUT=dir CAM='{...}' node piano.cjs test 55 60   |   film FROM TO (frames at 30 a second, from START, a second of the song)
// PARTS: the arrangement Stagehand wrote (../stagehand/piano/README.md), kept outside the repository. Encode with piano-enc.py.
// xr.js: npx esbuild xr-device.js --bundle --outfile=xr.js  (iwer)
const fs=require('fs'),path=require('path'),os=require('os');
const ROOT=path.resolve(process.env.STAGEHAND||'Stagehand'), HERE=__dirname+'/../stagehand/piano/';
const { Companion, nowMs }=require(ROOT+'/src/main/services/companion'); const { Settings }=require(ROOT+'/src/main/services/settings');
const { chromium }=require('playwright');
const AP=JSON.parse(fs.readFileSync(process.env.PARTS||'parts.json')), LENGTH=+process.env.LENGTH||199; const [mode,...rest]=process.argv.slice(2), nums=rest.map(Number);
const W=+process.env.W||1080, H=+process.env.H||1320, OUT=process.env.OUT||'out', START=+process.env.START||53.8; fs.mkdirSync(OUT,{recursive:true});
// where you sit, in metres from the middle of the keys; pitch in radians, fov the headset's up-and-down angle
const CAM=JSON.parse(process.env.CAM||'{"x":0,"y":0.5,"z":0.6,"pitch":-0.45,"fov":1.25}');
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hs-')); const settings=new Settings(path.join(dir,'settings.json')); await settings.load(); settings.set({companion:{port:0}});
  const songs=[{id:'s1',title:process.env.TITLE,artist:process.env.ARTIST,arrangements:[{type:'lead'}],length:LENGTH}];
  const c=new Companion({dir:path.join(dir,'Quest'),settings,library:{songs:()=>songs,get:id=>songs.find(s=>s.id===id)},staticDir:ROOT+'/src/companion',rendererDir:ROOT+'/src/renderer',pcName:'STAGE-PC'}); await c.setOn(true);
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,bypassCSP:true,viewport:{width:W,height:H},deviceScaleFactor:1}); const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('page error:',e.message.slice(0,300)));
  await page.route('**/__x/xr.js',r=>r.fulfill({body:fs.readFileSync(process.env.XRJS||'xr.js'),contentType:'text/javascript'}));
  // (Stagehand 4.66.1 reads `stuck` before it's set when a controller is there, which stops every headset frame:
  //  the served copy leaves that test out)
  await page.route('**/vr.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(ROOT+'/src/companion/vr.js','utf8').replace('live && !stuck && !back.quiet','live && !back.quiet').replace('scene.add(piano.root);','scene.add(piano.root); window.__close=()=>closeMenu(); window.__in={scene,camera,piano,renderer,THREE,venue,base};')}));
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
  const notes=AP.expert.notes;
  c.pushState({song:songs[0],pos:0,playing:false,speed:1,at:nowMs()});
  c.pushChart({song:'s1',aside:true,venue:'festival',lyrics:[],piano:{...AP.expert,words:[],opts:{...AP.expert.opts,level:'expert'},keyboard:true}});
  await page.evaluate(async fov=>{ await import('/__x/xr.js'); const d=window.__xr.d; d.ipd=0; d.fovy=fov; d.controlMode=undefined; },CAM.fov);
  await page.waitForTimeout(1500);
  await page.evaluate(()=>{ const b=document.querySelector('#topVr'); b.hidden=false; b.click(); });
  await page.waitForTimeout(8000);
  // take over the clock
  await page.evaluate(()=>{ const C=window.__clock, k=window.__companion.clock; k.add=()=>{}; k.offset=0; C.now=C.rn()+50; C.on=true; });
  await page.waitForTimeout(400);
  const base=await page.evaluate(()=>{ window.__c0=window.__clock.now+2000; return performance.timeOrigin+window.__c0; });
  c.pushState({song:songs[0],pos:START,playing:true,speed:1,at:base,pscore:null}); await page.waitForTimeout(300);
  const ev=[]; notes.forEach((n,i)=>{ const j=(((i*7919)%23)-11)/1000; ev.push([n[0]+j,1,n[2],n[4]],[n[0]+Math.max(.06,n[1]*.93)+j,0,n[2],0]); }); ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  await page.evaluate(({ev,cam,START})=>{ let k=0;
    window.__step=async(t)=>{ const C=window.__clock,s=window.__companion.stage; C.now=window.__c0+(t-START)*1000;
      while(k<ev.length&&ev[k][0]<=t){ const [et,on,m,v]=ev[k++]; s.pianoKey({on:!!on,m,v,at:performance.timeOrigin+window.__c0+(et-START)*1000}); }
      const I=window.__in, d=window.__xr.d; I.piano.root.updateWorldMatrix(true,false);
      const e=I.piano.root.matrixWorld.elements, yaw=Math.atan2(-e[2],e[0]);
      // (the headset's floor height is added on top of the device's own place)
      const eye=new I.THREE.Vector3().setFromMatrixPosition(I.renderer.xr.getCamera().matrixWorld), lift=eye.y-d.position.y;
      const p=new I.THREE.Vector3(cam.x,cam.y,cam.z).applyMatrix4(I.piano.root.matrixWorld); d.position.set(p.x,p.y-lift,p.z);
      const cy=Math.cos(yaw/2), sy=Math.sin(yaw/2), cx=Math.cos(cam.pitch/2), sx=Math.sin(cam.pitch/2); d.quaternion.set(cy*sx,sy*cx,-sy*sx,cy*cx);
      const q=[...C.q.values()]; C.q.clear(); for(const f of q) f(C.now); await new Promise(r=>C.rr(()=>r())); };
  },{ev:ev.filter(e=>e[0]>=START-3),cam:CAM,START});
  const st=t=>{ const n=notes.filter(x=>x[0]<=t-.1).length; c.pushState({song:songs[0],pos:START,playing:true,speed:1,at:base,pscore:{acc:1,streak:n,judged:n}}); };
  await page.addStyleTag({content:'#stageBar,.stage-bar,#stageInfo,#stageBack,#stageMenu,#stageVr,#stageAr{display:none!important}'});
  // only the venue and the piano: no floating buttons, controllers or words
  await page.evaluate(()=>{ const I=window.__in, keep=new Set([I.venue,I.piano.root]), draw=I.renderer.render.bind(I.renderer);
    I.renderer.render=(scene,cam)=>{ if(scene===I.scene) for(const o of scene.children) if(!keep.has(o)&&!o.isLight) o.visible=false; draw(scene,cam); }; });
  if(process.env.EVAL) await page.evaluate(process.env.EVAL);
  await page.evaluate(async S=>{ for(let i=0;i<6;i++) await window.__step(S-2.5+i*.05); window.__close(); await window.__step(S-2.1); },START);
  const walk=async t=>{ for(let u=Math.max(START-2,t-1.5);u<t-.001;u+=1/15) await page.evaluate(u=>window.__step(u),u); };
  if(mode==='film'){ const [a,b]=nums, t0=Date.now(); st(START+a/30); await walk(START+a/30);
    for(let f=a;f<b;f++){ const t=START+f/30; if(f%6===0) st(t); await page.evaluate(t=>window.__step(t),t); await page.screenshot({path:`${OUT}/f${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:95}); if(f%30===0)console.log('f',f,Date.now()-t0); } console.log('frames',b-a,Date.now()-t0,'ms'); }
  else for(const t of nums){ st(t); await walk(t); await page.evaluate(t=>window.__step(t),t); await page.waitForTimeout(300); const t0=Date.now(); await page.screenshot({path:`${OUT}/t${t}.png`});
    console.log('shot',t,Date.now()-t0,'ms',await page.evaluate(()=>JSON.stringify({st:window.__companion.stage.piano.status,root:window.__in.piano.root.position.toArray(),vis:window.__in.piano.root.visible,cv:[...document.querySelectorAll('canvas')].map(c=>c.width+'x'+c.height)}))); }
  await browser.close(); await c.stop(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
