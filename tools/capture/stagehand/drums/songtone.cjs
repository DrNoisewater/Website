// SH_AUDIT module: the rig room showing the tone read from the song's own file.  OUT=dir TITLE=.. TONE=name  (SH_ONLY_FOLDER, SECS)
const fs=require('fs'); const OUT=process.env.OUT||'out'; fs.mkdirSync(OUT,{recursive:true});
module.exports=async({page})=>{
  await page.setViewportSize({width:1600,height:1000});
  await page.evaluate(()=>{ localStorage.setItem('stagehand.highway',JSON.stringify({syncChecked:true,venue:'festival',part:'lead',showFps:false,watch:false})); localStorage.setItem('stagehand.guide','1'); });
  await page.reload(); await page.waitForTimeout(3000);
  await page.evaluate(async title=>{ document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove()); const a=await import('./js/actions.js'); const {state}=await import('./js/store.js'); const s=[...state.songs.values()].find(x=>x.title.includes(title)); a.playAs(s.id,'guitar','lead').catch(e=>console.error(e.message)); },process.env.TITLE);
  await page.waitForFunction(()=>{ const r=document.querySelector('.highway'); return r&&!r.hidden&&r.__hw.tab; },null,{timeout:90000}); await page.waitForTimeout(5000);
  console.log('tone',await page.evaluate(async want=>{ document.querySelectorAll('.modal-backdrop,.hw-syncbox').forEach(m=>m.remove()); const {engine}=await import('./js/stage.js'); engine.pause();
    const all=document.querySelector('.highway').__hw.tab.songTones.tones, t=all.find(x=>x.name===want)||all[0]; (await import('./js/rigroom.js')).openRig({title:"The song's tone",tone:t}); return JSON.stringify([all.map(x=>x.name),t]); },process.env.TONE));
  await page.waitForTimeout(4000); await page.addStyleTag({content:'.toasts,.toast,.enc,.enc-bubble,.enc-fx,.sw-badge{display:none!important}'}); await page.waitForTimeout(500);
  await page.screenshot({path:`${OUT}/full.png`});
  const c=await page.context().newCDPSession(page); const r=await c.send('Page.captureScreenshot',{format:'png',clip:{x:180,y:117,width:1250,height:429,scale:2}}); fs.writeFileSync(`${OUT}/rig.png`,Buffer.from(r.data,'base64'));
  process.exit(0);
};
