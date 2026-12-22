import os,asyncio,base64,http.server,threading,functools
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); STAGEHAND=os.environ.get('STAGEHAND',HERE+'/../../Stagehand')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=STAGEHAND+'/src/renderer'));threading.Thread(target=srv.serve_forever,daemon=True).start()
JS=r'''async (song)=>{
 const G=await import('/js/groove.js'), P=await import('/js/pianogrand.js'); const SR=48000,N=Math.ceil((song.length+.4)*SR),B=60/song.bpm,S=B/4;
 const enc=b=>{const n=b.length,o=new Int16Array(n*2),l=b.getChannelData(0),r=b.getChannelData(1);for(let i=0;i<n;i++){o[i*2]=Math.max(-1,Math.min(1,l[i]))*32700;o[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32700}let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
 // drums: Stagehand's punk groove, with fills
 const c=new OfflineAudioContext(2,N,SR),V=G.makeVoices(c),pat=G.PATTERNS.find(p=>p.id==='punk'),mix=c.createGain();mix.connect(c.destination);
 const room=c.createConvolver(),ir=c.createBuffer(2,SR*.5,SR);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/SR*13)*.35}room.buffer=ir;const send=c.createGain();send.gain.value=.3;send.connect(room);room.connect(mix);
 const hit=(b,t,g,pan=0)=>{const s=c.createBufferSource(),v=c.createGain(),p=c.createStereoPanner();s.buffer=b;v.gain.value=g;p.pan.value=pan;s.connect(v).connect(p);p.connect(mix);p.connect(send);s.start(t)};
 const crash=c.createBuffer(1,SR*1.8,SR);{const d=crash.getChannelData(0);let lp=0;for(let i=0;i<d.length;i++){const z=Math.random()*2-1;lp+=.6*(z-lp);d[i]=(z-lp)*Math.exp(-i/SR*2.6)*.55}}
 const LAST=song.chords.length-1, metal={k:[0,2,3,6,8,10,11,14],s:[4,12],h:[0,2,4,6,8,10,12,14]}, big={k:[0,3,6,8,10,11],s:[4,12],h:[0,4,8,12]};
 for(let bar=0;bar<=LAST;bar++){const t0=bar*4*B;if(bar===LAST){hit(V.kick,t0,1);hit(V.snare,t0,.85);hit(crash,t0,.9,.3);hit(crash,t0+.004,.6,-.4);continue}
  const fill=[1,9,17].includes(bar), chorus=bar>=10, p=chorus?big:metal;
  if(bar<2){for(const s of [0,6,10,12,...(bar?[14]:[])]){hit(V.kick,t0+s*S,1);hit(V.snare,t0+s*S,.75);hit(crash,t0+s*S,s?.22:.6,.3)}for(const s of [2,3,4,5,8,9])hit(V.kick,t0+s*S,.7);if(!bar)continue}
  for(let s=0;s<16;s++){const t=t0+s*S;if(bar<2)continue;if(fill&&s>=8){hit(V.snare,t,.45+.06*(s-8));if(s%4===0)hit(V.kick,t,.9);continue}if(p.k.includes(s))hit(V.kick,t,.95);if(p.s.includes(s))hit(V.snare,t,.92);if(p.h.includes(s))chorus?hit(crash,t,.2,.3):hit(V.hat,t,s%4?.42:.62,.25)}
  if([2,6,10,12,14,16].includes(bar))hit(crash,t0,.6,.3)}
 const drums=enc(await c.startRendering());
 // piano: the recorded grand
 const q=new OfflineAudioContext(2,N,SR),dry=q.createGain(),wet=q.createGain();dry.connect(q.destination);const cv=q.createConvolver();cv.buffer=(()=>{const b=q.createBuffer(2,SR*1.6,SR);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/SR*4.2)*.12}return b})();wet.connect(cv).connect(q.destination);
 await P.loadGrand(q,new URL('/sounds/grand/',location.href));
 for(const n of [...song.piano.right,...song.piano.left]){const v=P.grandVoice({ctx:q,clean:dry,wet},'grand',n.midi,n.vel,n.t+.0005);v&&(v.release?v.release(n.t+n.d):0)}
 const piano=enc(await q.startRendering());return {drums,piano}}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(); pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('C',m.text) if m.type in('error','warning') else None)
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/fonts/',wait_until='commit')
        import json,wave
        r=await pg.evaluate(JS,json.load(open(HERE+'/song.json')))
        for k,v in r.items():
            if k=='drums': continue   # the real kit comes from band.py
            w=wave.open(f'{HERE}/{k}.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(48000);w.writeframes(base64.b64decode(v));w.close()
        await b.close()
asyncio.run(main())
