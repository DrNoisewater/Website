// The clean recordings go through Stagehand's own amps (rig-dsp.wasm), at double speed so the drive stays smooth. Speaker cabinets are added in mix.py.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const HERE=new URL('.',import.meta.url).pathname, SH=(process.env.STAGEHAND||HERE+'../../Stagehand')+'/src/renderer/', SR=96000, G=JSON.parse(fs.readFileSync(SH+'data/gear2014.json'));
const read=f=>{ const b=execFileSync('ffmpeg',['-v','error','-i',f,'-ac','1','-ar',String(SR),'-f','f32le','-'],{maxBuffer:1e9}); return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)); };
const save=(f,x)=>{ let m=0; for(const v of x) m=Math.max(m,Math.abs(v)); const o=x.map(v=>v/m*.9); execFileSync('ffmpeg',['-y','-v','error','-f','f32le','-ar',String(SR),'-ac','1','-i','-','-ar','48000','-c:a','pcm_f32le',f],{input:Buffer.from(o.buffer),maxBuffer:1e9}); return m; };
const x=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(SH+'worklets/rig-dsp.wasm')),{}).exports, need=x.mem_needed(); if(need>x.memory.buffer.byteLength) x.memory.grow(Math.ceil((need-x.memory.buffer.byteLength)/65536));
const spec=(kind,gear)=>{ let s=`kind\t${kind}\n`; for(const [slot,key,kn={}] of gear){ s+=`gear\t${slot}\t${key}\n`; for(const [n,,lo,hi,d] of G[key]?.k||[]) s+=`k\t${n}\t${n in kn?kn[n]:d}\t${lo}\t${hi}\n`; } return s; };
const amp=(sig,sp,gain)=>{ if(!x.init(SR)) throw Error('init'); const b=Buffer.from(sp+'\0'); new Uint8Array(x.memory.buffer,x.buf_spec(),b.length).set(b); if(!x.build(0)) throw Error('build'); x.select(0); const i=new Float32Array(x.memory.buffer,x.buf_in(),128), l=new Float32Array(x.memory.buffer,x.buf_l(),128), o=new Float32Array(sig.length); for(let p=0;p<sig.length;p+=128){ for(let k=0;k<128;k++) i[k]=(sig[p+k]||0)*gain; x.process(128); for(let k=0;k<128&&p+k<o.length;k++) o[p+k]=l[k]; } return o; };
const run=(name,kind,gear,gain)=>console.log(name,save(`${HERE}amp-${name}.wav`,amp(read(`${HERE}di-${name}.wav`),spec(kind,gear),gain)).toFixed(3));
run('left','guitar',[['amp','Amp_MarshallJCM800',{PreAmp:66,Bass:42,Mid:66,Treble:52,Presence:42}]],.8);
run('right','guitar',[['amp','Amp_MarshallPlexi',{'Loudness 1':80,'Loudness 2':46,Bass:44,Mid:62,Treble:52,Presence:42}]],.8);
run('lead','guitar',[['pre','Pedal_SuperDrive',{Gain:26,Tone:48}],['amp','Amp_MarshallJCM800',{PreAmp:66,Bass:46,Mid:72,Treble:50,Presence:40}]],.45);
run('lead2','guitar',[['amp','Amp_MarshallPlexi',{'Loudness 1':80,'Loudness 2':50,Bass:48,Mid:66,Treble:48,Presence:38}]],.45);
run('bass','bass',[['amp','Bass_Amp_BT600B',{Gain:28,Compression:45}]],.45);
