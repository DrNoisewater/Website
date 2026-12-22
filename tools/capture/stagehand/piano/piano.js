// Stagehand's recorded grand playing the parts Stagehand wrote, one file per level
const http=require('http'),fs=require('fs'),path=require('path'); const { chromium }=require('playwright'); const R=(process.env.STAGEHAND||'../stagehand')+'/src/renderer';
const parts=JSON.parse(fs.readFileSync('app-parts.json'));
const srv=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));if(q.url==='/'){r.setHeader('content-type','text/html');return r.end('<p>')}fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',f.endsWith('.js')?'text/javascript':f.endsWith('.json')?'application/json':'application/octet-stream');r.end(d)})}).listen(0,async()=>{
  const b=await chromium.launch(); const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  for(const lv of Object.keys(parts)){ const s=await p.evaluate(async notes=>{ const P=await import('/js/pianogrand.js'); const SR=48000,N=Math.ceil(31.8*SR),q=new OfflineAudioContext(2,N,SR),dry=q.createGain(),wet=q.createGain(); dry.connect(q.destination);
      const cv=q.createConvolver(),ir=q.createBuffer(2,SR*1.6,SR); for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/SR*4.2)*.12} cv.buffer=ir; wet.connect(cv).connect(q.destination);
      await P.loadGrand(q,new URL('/sounds/grand/',location.href)); for(const [t,d,m,h,v] of notes){const x=P.grandVoice({ctx:q,clean:dry,wet},'grand',m,v/127,t+.0005); if(x&&x.release)x.release(t+d)}
      const a=await q.startRendering(),L=a.getChannelData(0),Rr=a.getChannelData(1),o=new Float32Array(N*2);for(let i=0;i<N;i++){o[i*2]=L[i];o[i*2+1]=Rr[i]} const u=new Uint8Array(o.buffer);let z='';for(let i=0;i<u.length;i+=32768)z+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(z)},parts[lv].notes);
    fs.writeFileSync(`p-${lv}.f32`,Buffer.from(s,'base64')); console.log(lv,'ok'); }
  await b.close(); srv.close(); process.exit(0); });
