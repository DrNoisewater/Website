// Stagehand's recorded grand playing a stretch of the parts Stagehand wrote, one raw file per level (p-LEVEL.f32)
//   STAGEHAND=clone PARTS=/path/parts.json FROM=44.4 SECS=26 node piano.cjs [easy,medium,hard,expert]
const http=require('http'),fs=require('fs'),path=require('path'); const { chromium }=require('playwright'); const R=(process.env.STAGEHAND||'../stagehand')+'/src/renderer';
const parts=JSON.parse(fs.readFileSync(process.env.PARTS||'parts.json')), FROM=+process.env.FROM||44.4, SECS=+process.env.SECS||26, levels=(process.argv[2]||Object.keys(parts).join()).split(',');
const srv=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));if(q.url==='/'){r.setHeader('content-type','text/html');return r.end('<p>')}fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',f.endsWith('.js')?'text/javascript':f.endsWith('.json')?'application/json':'application/octet-stream');r.end(d)})}).listen(0,async()=>{
  const b=await chromium.launch(); const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  for(const lv of levels){ // what's sounding in the stretch, including keys already held when it begins
    const notes=parts[lv].notes.filter(n=>n[0]<FROM+SECS&&n[0]+n[1]>FROM).map(([t,d,m,h,v])=>[Math.max(0,t-FROM),d-Math.max(0,FROM-t),m,h,v]);
    const s=await p.evaluate(async({notes,SECS})=>{ const P=await import('/js/pianogrand.js'); const SR=48000,N=Math.ceil(SECS*SR),q=new OfflineAudioContext(2,N,SR),dry=q.createGain(),wet=q.createGain(); dry.connect(q.destination);
      const cv=q.createConvolver(),ir=q.createBuffer(2,SR*1.6,SR); for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/SR*4.2)*.12} cv.buffer=ir; wet.connect(cv).connect(q.destination);
      await P.loadGrand(q,new URL('/sounds/grand/',location.href)); for(const [t,d,m,h,v] of notes){const x=P.grandVoice({ctx:q,clean:dry,wet},'grand',m,v/127,t+.0005); if(x&&x.release)x.release(t+d)}
      const a=await q.startRendering(),L=a.getChannelData(0),Rr=a.getChannelData(1),o=new Float32Array(N*2);for(let i=0;i<N;i++){o[i*2]=L[i];o[i*2+1]=Rr[i]} const u=new Uint8Array(o.buffer);let z='';for(let i=0;i<u.length;i+=32768)z+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(z)},{notes,SECS});
    fs.writeFileSync(`p-${lv}.f32`,Buffer.from(s,'base64')); console.log(lv,notes.length,'notes'); }
  await b.close(); srv.close(); process.exit(0); });
