// SH_AUDIT module: two pictures of the Drums page, with a pretend electronic kit: the drawn kit, and your own beat on its little road.
//   OUT=/tmp/p SH_AUDIT=.../drumpage.cjs  (through run.sh)
const fs=require('fs'); const OUT=process.env.OUT||'out'; fs.mkdirSync(OUT,{recursive:true});
module.exports=async({page})=>{
  await page.addInitScript(()=>{ const pad=Object.assign(new EventTarget(),{id:'k1',name:'Alesis Nitro',manufacturer:'Alesis',state:'connected',type:'input'}); const access=Object.assign(new EventTarget(),{inputs:new Map([['k1',pad]]),outputs:new Map(),onstatechange:null}); navigator.requestMIDIAccess=async()=>access;
    window.__hit=(note,vel=110)=>{ const e=new Event('midimessage'); Object.defineProperty(e,'data',{value:new Uint8Array([0x99,note,vel])}); pad.dispatchEvent(e); }; });
  await page.setViewportSize({width:1600,height:1000});
  // a two-bar beat built up in layers: hi-hat, kick, snare, then toms and a crash
  await page.evaluate(()=>{ const h=[]; const add=(b,p,v)=>h.push([p,b,v,0]); for(let i=0;i<16;i++) if(i<14) add(i/2,'hat',i%2?.5:.8);
    for(const b of [0,.75,2.5,4,4.75,6]) add(b,'kick',.9); for(const b of [1,3,5]) add(b,'snare',.95); add(0,'crash',1); add(6.5,'tom1',.8); add(7,'tom2',.85); add(7.25,'tom2',.7); add(7.5,'floor',.9);
    localStorage.setItem('stagehand.beats',JSON.stringify([{id:'b1',name:'Beat 1',hits:h,bars:2,bpm:100}])); localStorage.setItem('stagehand.jamview','road'); localStorage.setItem('stagehand.guide','1'); });
  await page.reload(); await page.waitForTimeout(3000);
  await page.evaluate(async()=>{ document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove()); (await import('./js/drumsound.js')).drumSound.setOwn('Alesis Nitro',true); (await import('./js/store.js')).setPage('drums'); });
  await page.waitForTimeout(6000);
  await page.addStyleTag({content:'.toasts,.toast,.lvup,.enc,.enc-bubble,.enc-fx,.sw-badge,.cameo{display:none!important}'});
  const boxes=async()=>console.log(await page.evaluate(()=>JSON.stringify(['.ks-root','.ks-stage','.dj-root','.dj-road','.dj-shelf'].map(s=>{ const e=document.querySelector(s); if(!e) return [s]; const r=e.getBoundingClientRect(); return [s,Math.round(r.x),Math.round(r.y+scrollY),Math.round(r.width),Math.round(r.height)]; }))));
  await boxes();
  // the kit, two pieces just struck
  const view=async sel=>{ await page.evaluate(s=>document.querySelector(s).scrollIntoView({block:'center'}),sel); await page.waitForTimeout(800); };
  await view('.ks-root'); await page.evaluate(()=>{ window.__hit(38); window.__hit(49); document.getAnimations().forEach(a=>{ const t=a.effect&&a.effect.target; if(t&&t.closest&&t.closest('.ks-root')){ a.pause(); a.currentTime=30; } }); }); await page.screenshot({path:`${OUT}/kit.png`});
  console.log(await page.evaluate(()=>JSON.stringify(document.querySelector('.ks-root').getBoundingClientRect())));
  // your beat: opened from the shelf and going round
  console.log(await page.evaluate(()=>{ const j=document.querySelector('.dj-root'); return JSON.stringify([!!j, j&&j.querySelector('.dj-shelf').innerText.slice(0,200), (localStorage.getItem('stagehand.beats')||'').slice(0,80)]); }));
  await page.locator('.dj-card button',{hasText:'Open'}).first().click(); await page.waitForTimeout(400); await page.locator('button.dj-play').click(); await page.waitForTimeout(2600);
  await view('.dj-road'); await page.screenshot({path:`${OUT}/beats.png`});
  console.log(await page.evaluate(()=>JSON.stringify(['.dj-road','.dj-root'].map(s=>document.querySelector(s).getBoundingClientRect()))));
  process.exit(0);
};
