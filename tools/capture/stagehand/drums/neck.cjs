// SH_AUDIT module: a real (Creative Commons) song from a folder of the user's own files, on the guitar or bass highway or in the singing view.
//   SH_ONLY_FOLDER=<folder with the .psarc> SECS=200 TITLE='Code Monkey' MODE=guitar|sing PARTN=lead|bass STEM=vocals.wav (singing)
//   START=44.4 DO=test|dry|film AT=.. FRAMES=0,780. Nothing from the files is kept in this repository.
const fs=require('fs'); const OUT=process.env.OUT||'out', DO=process.env.DO||'test', SING=process.env.MODE==='sing', TITLE=process.env.TITLE, START=+process.env.START||0, PARTN=process.env.PARTN||'lead'; fs.mkdirSync(OUT,{recursive:true});
module.exports=async({page})=>{
  if(process.env.STEM){ await page.route('**/__stem/vocals.wav',r=>r.fulfill({body:fs.readFileSync(process.env.STEM),contentType:'audio/wav'}));
    // the tune is read with Stagehand's Singer reader add-on; its built-in reader takes this singer for an octave higher or lower every other word
    if(!process.env.TRACK) throw new Error('set TRACK to what singer.mjs wrote'); await page.route('**/__stem/track.json',r=>r.fulfill({path:process.env.TRACK,contentType:'application/json'}));
    // Stagehand 4.66.1 fades a long word's bar once its middle has gone by, while it's still being sung. Shown here as it will be once that's put right.
    await page.route('**/js/singlane.js',async r=>{ const q=await r.fetch(), b=await q.text(), w='fade((x0 + x1) / 2) * (x0 >'; await r.fulfill({response:q,body:b.includes(w)?b.replace(w,'fade(x1 > nowX ? nowX : (x0 + x1) / 2) * (x0 >'):b}); }); }
  await page.addInitScript(stem=>{
    const rn=performance.now.bind(performance),rr=window.requestAnimationFrame.bind(window),rc=window.cancelAnimationFrame.bind(window); const C=window.__clock={on:false,now:0,q:new Map(),id:1e9,rr,rn};
    performance.now=()=>C.on?C.now:rn(); window.requestAnimationFrame=f=>C.on?(C.q.set(++C.id,f),C.id):rr(t=>C.on?C.q.set(++C.id,f):f(t)); window.cancelAnimationFrame=i=>{C.q.delete(i)||rc(i)};
    // the singing view reads the song's tune off its vocals, split from the recording
    if(stem) window.stagehand.stems.status=async()=>({state:'ready',stems:[{name:'vocals',url:'/__stem/vocals.wav'}]});
    if(stem){ window.stagehand.singer={...window.stagehand.singer,status:async()=>({installed:true,size:361688443})}; const W=window.Worker; window.Worker=class extends W{ postMessage(m,t){ if(!(m&&m.modelUrl)) return super.postMessage(m,t);
      // the singer reader has read the song already (singer.mjs): the rest is done by the app's own code, as in its worker
      (async()=>{ const V=window.__voice=window.__voice||await fetch('/__stem/track.json').then(r=>r.json()); const {readSyllable,singerLine}=await import(new URL('js/vocal-melody.js',document.baseURI).href); const track={...V,midi:Float32Array.from(V.midi,v=>v??NaN),clear:Float32Array.from(V.clear)};
        this.dispatchEvent(new MessageEvent('message',{data:m.wantTrack?{id:m.id,notes:[],line:null,track,by:'model'}:{id:m.id,notes:m.syl.map(x=>readSyllable(track,x)),line:singerLine(track,m.syl),by:'model'}})); })().catch(e=>console.error(e.message)); } }; }
  },!!process.env.STEM);
  await page.setViewportSize({width:+process.env.W||1280,height:+process.env.H||800});
  await page.evaluate(([part,level])=>{ localStorage.setItem('stagehand.highway',JSON.stringify({syncChecked:true,venue:'festival',lyrics:true,part,showFps:false,detect:true,watch:false})); localStorage.setItem('stagehand.guide','1'); localStorage.setItem('stagehand.sing',JSON.stringify({level,look:'bars',tipSeen:true,micDelay:0})); localStorage.setItem('stagehand.hwlook.v1',JSON.stringify({gfx:{preset:'ultra'}})); },[PARTN,process.env.LEVEL||'easy']);
  await page.reload(); await page.waitForTimeout(3000);
  // every note is played and counts; singing: a voice on every note
  await page.evaluate(async sing=>{ const {Judge}=await import('./js/detect.js'); Judge.prototype.push=function(){};
    Judge.prototype._judge=function(t){ const T=this.targets; while(this.next<T.length&&T[this.next].t+.04<t){ const g=T[this.next], i=this.next++; if(g.linked){const p=this.state.get(g.parent); if(p)this.state.set(g.id,{...p,linked:true}); continue;} if(this.state.has(g.id))continue;
      const ok=!(window.__miss&&window.__miss(g,i)); this.state.set(g.id,{result:ok?'hit':'miss',at:t,cents:ok?3:null,offset:ok?((i*7)%21)-10:null}); this.judged++; if(ok){ this.hits++; this.streak++; this.best=Math.max(this.best,this.streak); } else this.streak=0; this.events.push({id:g.id,hit:ok}); } };
    const {rig}=await import('./js/rig.js'); Object.defineProperty(rig,'on',{configurable:true,get:()=>true,set:()=>{}});
    if(sing){ const {mic}=await import('./js/mic.js'); Object.defineProperty(mic,'on',{configurable:true,get:()=>true,set:()=>{}}); mic.start=async()=>true; mic.stop=()=>{};
      // the voice is the singer you hear: their own pitch at this moment, from the same reading. A word they cut short is held to its end, as somebody singing along does.
      mic.read=()=>{ const V=window.__voice, h=document.querySelector('.highway'), J=h&&h.__hw.sing.state.judge, no={voiced:false,midi:null,level:.004}; if(!V||!J) return no; const t=window.__T??-3, at=x=>Math.round((x-V.t0)/V.hop), ok=f=>V.clear[f]>=.5&&V.midi[f]!=null;
        const n=J.syl.find(v=>t>=v.t-.02&&t<v.t+v.d-.03); if(!n) return no; const f=at(t), a=at(n.t-.02), b=at(n.t+n.d); let k=f; while(k>a&&!ok(k))k--; if(!ok(k)){ k=f; while(k<b&&!ok(k))k++; }
        return ok(k)?{voiced:true,midi:V.midi[k],level:.12}:no; }; } },SING);
  console.log(await page.evaluate(async([title,sing,part])=>{ document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove()); const a=await import('./js/actions.js'); const {state}=await import('./js/store.js'); const s=[...state.songs.values()].find(x=>x.title.includes(title)); a.playAs(s.id,'guitar',part).catch(e=>console.error(e.message)); return JSON.stringify({t:s.title,a:s.artist,l:s.length}); },[TITLE,SING,PARTN]));
  await page.waitForFunction(()=>{ const r=document.querySelector('.highway'); return r&&!r.hidden&&r.__hw.tab; },null,{timeout:90000});
  await page.waitForTimeout(6000);
  if(SING){ await page.evaluate(()=>document.querySelector('.highway').__hw.playAs('karaoke'));
    await page.waitForFunction(START=>{ const S=document.querySelector('.highway').__hw.sing.state; return S.cur&&S.judge&&S.cur.syl.filter(v=>v.p!=null&&v.p<100&&v.t>START&&v.t<START+26).length>15; },START,{timeout:60000}); await page.waitForTimeout(4000); }
  if(SING) console.log(await page.evaluate(START=>{ const S=document.querySelector('.highway').__hw.sing.state; return JSON.stringify([S.check,S.judge.syl.filter(v=>v.t>START&&v.t<START+26).map(v=>[+v.t.toFixed(1),v.w,v.p])]); },START));
  await page.evaluate(()=>{ document.querySelectorAll('.modal-backdrop,.hw-syncbox').forEach(m=>m.remove()); });
  await page.addStyleTag({content:'.toasts,.toast,.lvup,.enc,.enc-bubble,.enc-fx,.sw-badge,.highway .hw-top .hw-rig-tone>span:not(.real),.highway .hw-top .hw-rig-tone>svg:last-child'+(DO==='card'?'':',.hw-card')+'{display:none!important}.highway.hw-quiet .hw-top{opacity:1!important;visibility:visible!important}'+(process.env.CSS||'')});
  await page.evaluate(async()=>{ const {engine}=await import('./js/stage.js'); engine.pause(); if(engine.ctx) engine.ctx.suspend(); /* the sound underneath stays stopped: nothing may play it, move it or end the song */ engine.play=async()=>{}; engine.seek=()=>{}; { const d=engine.dispatchEvent.bind(engine); engine.dispatchEvent=e=>e.type==='ended'?true:d(e); }
    window.__T=-3; Object.defineProperty(engine,'position',{configurable:true,get:()=>window.__T}); Object.defineProperty(engine,'playing',{configurable:true,get:()=>true,set:()=>{}}); Object.defineProperty(engine,'speed',{configurable:true,get:()=>1,set:()=>{}});
    const C=window.__clock; C.base=C.rn()+100; C.now=C.base; C.on=true;
    window.__step=async t=>{ window.__T=t; C.now=C.base+(t+3)*1000; const q=[...C.q.values()]; C.q.clear(); for(const f of q)f(C.now); await new Promise(r=>C.rr(()=>r())); }; });
  // the clock must be ours and nothing missed, at every step; anything else stops the run at once
  const read=()=>page.evaluate(sing=>{ const H=document.querySelector('.highway').__hw, J=sing?H.sing.state.judge:window.__shHighway.judge(); return {vis:H.vis,clock:H.clock,hits:J?J.hits:-1,judged:J?J.judged:-1,streak:J?J.streak:-1}; },SING);
  let prev=0; const check=async t=>{ const r=await read(); if(Math.abs(r.clock-t)>.02||Math.abs(r.vis-t)>.02||r.judged<0||(!SING&&(r.hits!==r.judged||r.streak<prev))){ console.log('BROKEN at',t,JSON.stringify(r),'after streak',prev); process.exit(1); } prev=r.streak; };
  const [a,b]=(process.env.FRAMES||'0,1').split(',').map(Number), t0=Date.now();
  if(DO==='card'){ // the score card: the whole song, a few slips and one harder section (CARD=its name)
    console.log(await page.evaluate(want=>{ const t=document.querySelector('.highway').__hw.tab, x=t.sections.find(s=>(s.label||s.name).toLowerCase().includes(want))||t.sections[2]; window.__miss=(g,i)=>g.t>=x.start&&g.t<x.end?i%5===3:i%47===11; window.__end=t.length; return JSON.stringify(t.sections.map(s=>[s.label||s.name,s.start,s.end])); },process.env.CARD));
    await page.setViewportSize({width:400,height:250});
    const end=await page.evaluate(()=>window.__end); for(let t=-1;t<end;t+=.25) await page.evaluate(t=>window.__step(t),t); console.log('walked',Date.now()-t0);
    await page.setViewportSize({width:1600,height:1000}); await page.evaluate(()=>{ const J=window.__shHighway.judge(); J.tick(1e4); document.querySelector('.highway').__hw.showCard(); });
    for(let i=0;i<30;i++) await page.evaluate(t=>window.__step(t),end-.3+i*.001); await page.waitForTimeout(2500); await page.evaluate(t=>window.__step(t),end-.2); await page.screenshot({path:`${OUT}/card.png`}); console.log('card',JSON.stringify(await read())); process.exit(0); }
  if(DO==='test'){ let t=START-4; for(const at of (process.env.AT||String(START+4)).split(',').map(Number)){ for(;t<at-.001;t+=1/15) await page.evaluate(t=>window.__step(t),t); await page.evaluate(t=>window.__step(t),at); await page.screenshot({path:`${OUT}/t${at}.png`}); console.log('shot',at,Date.now()-t0,'ms',JSON.stringify(await read())); } process.exit(0); }
  for(let t=START+a/30-(SING?14:6);t<START+a/30-.001;t+=1/15) await page.evaluate(t=>window.__step(t),t); console.log('walked',Date.now()-t0);
  if(DO==='dry'){ for(let f=a;f<b;f++){ const t=START+f/30; await page.evaluate(t=>window.__step(t),t); await check(t); if(f%150===0)console.log('dry',f); } console.log('DRY OK',b-a,JSON.stringify(await read())); if(SING) console.log('missed',await page.evaluate(START=>{ const J=document.querySelector('.highway').__hw.sing.state.judge; return JSON.stringify(J.syl.map((v,i)=>[+v.t.toFixed(1),v.w||v.text,J.result[i]]).filter(x=>x[0]>START-1&&x[0]<START+26)); },START)); process.exit(0); }
  for(let f=a;f<b;f++){ await page.evaluate(t=>window.__step(t),START+f/30); await check(START+f/30); await page.screenshot({path:`${OUT}/f${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:95}); if(f%60===0)console.log('f',f,Date.now()-t0,JSON.stringify(await read())); }
  console.log('frames',b-a,Date.now()-t0,'ms'); process.exit(0);
};
