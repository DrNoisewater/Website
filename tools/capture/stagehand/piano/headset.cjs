// The headset's side of Stagehand, running in a pretend Quest 3 in a made-up music studio. SCENE and times from the command line.
//   node headset.cjs test 4 20       (pictures at those seconds of the film)    node headset.cjs film 0 780 (frames from-to, 30 a second)
// Run it in a work folder outside the repository, with xr.js (esbuild of xr-entry.js) and studio.glts (room.mjs) in it.
//   STAGEHAND=clone PARTS=parts.json WORDS=words.json TITLE=.. ARTIST=.. FROM=44.4 (second of the song) SWITCH=13 (second of the film the room goes)
const fs=require('fs'),path=require('path'),os=require('os');
const ROOT=process.env.STAGEHAND||'../stagehand';
const { Companion, nowMs }=require(ROOT+'/src/main/services/companion'); const { Settings }=require(ROOT+'/src/main/services/settings');
const { chromium }=require('playwright');
const AP=JSON.parse(fs.readFileSync(process.env.PARTS||'parts.json')), words=process.env.WORDS?JSON.parse(fs.readFileSync(process.env.WORDS)):[];
const FROM=+process.env.FROM||44.4, SWITCH=+process.env.SWITCH||13, LENGTH=+process.env.LENGTH||199; const [mode,...rest]=process.argv.slice(2); const nums=rest.map(Number);
const LEVEL=process.env.LEVEL||'expert', W=+process.env.W||1280, H=+process.env.H||800, OUT=process.env.OUT||'out'; fs.mkdirSync(OUT,{recursive:true});
const lines=[]; for(const v of words){(lines[v.line]=lines[v.line]||[]).push([v.t,v.d,v.text,/-$/.test(v.text)?1:0]);}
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
  const notes=AP[LEVEL].notes;
  c.pushState({song:songs[0],pos:0,playing:false,speed:1,at:nowMs()});
  c.pushChart({song:'s1',aside:true,venue:process.env.VENUE||'festival',lyrics:lines.filter(Boolean),piano:{...AP[LEVEL],opts:{...AP[LEVEL].opts,level:LEVEL},keyboard:true}});
  await page.evaluate(async()=>{ await import('/__x/xr.js'); const {d,sem}=window.__xr; sem.addEnvironment('studio','/__x/studio.glts'); await sem.loadDefaultEnvironment('studio'); d.ipd=0; d.fovy=+(new URLSearchParams(location.search).get('f')||1.12); d.controlMode=undefined; });
  await page.waitForTimeout(1500);
  await page.evaluate(async m=>{ const b=document.querySelector(m==='vr'?'#topVr':'#topAr'); b.hidden=false; b.click(); },process.env.MODE||'ar');
  await page.waitForTimeout(5000);
  const info=await page.evaluate(()=>{ const pi=window.__piano, s=window.__companion.stage; if(!pi) return 'no piano';
    const g=pi.group; g.updateWorldMatrix(true,true); const e=g.matrixWorld.elements; const at=(x,y,z)=>[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];
    const I=window.__in, cw=new I.THREE.Vector3().setFromMatrixPosition(I.renderer.xr.getCamera().matrixWorld), dp=window.__xr.d.position, off=[0,cw.y-dp.y,0];
    const o=at(0,pi.top,pi.z0).map((v,i)=>v+off[i]), yaw=Math.atan2(-e[2],e[0]); window.__at=at; window.__yaw=yaw;
    const r=s.piano.room; r.wantsAnchorOff=1; Object.defineProperty(r,'wantsAnchor',{get:()=>false}); r._set({x:o[0],y:o[1],z:o[2],yaw,scale:1},'fit'); r.lock(); s.menu.close&&s.menu.close();
    return {o,yaw,off,status:s.piano.status,inVr:s.inVr,pass:s.passthrough,fov:window.__xr.d.fovy}; });
  console.log(JSON.stringify(info));
  // take over the clock
  await page.evaluate(()=>{ const C=window.__clock, k=window.__companion.clock; k.add=()=>{}; k.offset=0; C.now=C.rn()+50; C.on=true; });
  await page.waitForTimeout(400);
  const base=await page.evaluate(()=>{ window.__c0=window.__clock.now+4500; return performance.timeOrigin+window.__c0; });
  c.pushState({song:songs[0],pos:FROM,playing:true,speed:1,at:base,pscore:null}); await page.waitForTimeout(300);
  // your playing: every note, a touch early or late, as a person would
  const ev=[]; notes.forEach((n,i)=>{ const j=(((i*7919)%23)-11)/1000; ev.push([n[0]+j,1,n[2],n[4]],[n[0]+Math.max(.06,n[1]*.93)+j,0,n[2],0]); }); ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  await page.evaluate(({ev,cam,FROM})=>{ window.__ev=ev; let k=0; const down=new Map(); window.__seat=cam;
    window.__step=async(t)=>{ const C=window.__clock,s=window.__companion.stage; C.now=window.__c0+(t-FROM)*1000;
      while(k<ev.length&&ev[k][0]<=t){ const [et,on,m,v]=ev[k++]; s.pianoKey({on:!!on,m,v,at:performance.timeOrigin+window.__c0+(et-FROM)*1000}); on?down.set(m,et):down.delete(m); }
      const K=window.__piano.keys; for(const m in K){ const o=K[m], a=down.has(+m)?Math.min(1,(t-down.get(+m))/.035+.3):0; o.d=a?a:Math.max(0,(o.d||0)-.45); o.mesh.position.y=o.y-.0085*o.d; o.mesh.rotation.x=.045*o.d; }
      const d=window.__xr.d, P=window.__seatAt?window.__seatAt(t-FROM):cam, p=window.__at(P.x,P.y,P.z); d.position.set(...p);
      const cy=Math.cos((window.__yaw+P.yaw)/2), sy=Math.sin((window.__yaw+P.yaw)/2), cx=Math.cos(P.pitch/2), sx=Math.sin(P.pitch/2); d.quaternion.set(cy*sx,sy*cx,-sy*sx,cy*cx);
      const q=[...C.q.values()]; C.q.clear(); for(const f of q) f(C.now); };
  },{ev:ev.filter(e=>e[0]>=FROM-3),FROM,cam:JSON.parse(process.env.CAM||'{"x":0,"y":1.24,"z":0.62,"yaw":0,"pitch":-0.52}')});
  const pscore=t=>{ const n=notes.filter(x=>x[0]<=t-.1).length; return {acc:n?1:1,streak:n,judged:n}; };
  const st=t=>c.pushState({song:songs[0],pos:FROM,playing:true,speed:1,at:base,pscore:pscore(t)});
  await page.addStyleTag({content:'#stageBar,.stage-bar,#stageInfo,#stageBack,#stageMenu,#stageVr,#stageAr{display:none!important}'});
  if(process.env.STAGE) await page.evaluate(()=>window.__room(false));
  await page.evaluate(fs.readFileSync(__dirname+'/seat.txt','utf8')); // how the head moves
  const extra=process.env.EVAL; if(extra) await page.evaluate(extra);
  await page.evaluate(async FROM=>{ for(let i=0;i<6;i++) await window.__step(FROM-3+i*.05); window.__close(); await window.__step(FROM-2.6); },FROM);
  const step=t=>page.evaluate(t=>window.__step(t),t), drawn=()=>page.evaluate(()=>new Promise(r=>window.__clock.rr(()=>r())));
  let at=FROM-2.6; const walk=async t=>{ for(;at<t-.001;at+=1/15) await step(at); };
  const stage=()=>page.evaluate(()=>window.__room(false));
  if(mode==='film'){ const [a,b]=nums, t0=Date.now(), sw=Math.round(SWITCH*30); if(a>sw) await stage(); await walk(FROM+a/30);
    for(let f=a;f<b;f++){ const t=FROM+f/30; if(f%6===0||f===a) st(t); if(f===sw) await stage(); await step(t); await drawn(); await page.screenshot({path:`${OUT}/f${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:95}); if(f%60===0)console.log('f',f,Date.now()-t0); } console.log('frames',b-a,Date.now()-t0,'ms'); }
  else { let on=false; for(const u of nums){ const t=FROM+u; if(u>=SWITCH&&!on){ await stage(); on=true; } st(t); await walk(t); await step(t); await drawn(); await page.waitForTimeout(400); const t0=Date.now(); await page.screenshot({path:`${OUT}/t${u}.png`}); console.log('shot',u,Date.now()-t0,'ms'); } }
  await browser.close(); await c.stop(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
