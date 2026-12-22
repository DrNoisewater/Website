const fs=require('fs'),D=__dirname+'/'; const S=JSON.parse(fs.readFileSync(__dirname+'/../../../../song/song.json','utf8'));
const beats=S.beats.map(b=>({t:b.t,m:b.measure})), sections=S.sections.map((s,i)=>({name:s.name.toLowerCase(),label:s.name,n:1,start:s.t,end:(S.sections[i+1]||{t:S.length}).t}));
const base={strings:6,capo:0,length:S.length,beats,sections,chords:[],anchors:[{t:0,end:S.length,fret:1,width:4}],handShapes:[],events:[],source:'sng',tuningName:'Drop D',cents:0,songTones:null,lyrics:S.vocals.map((v,i)=>({t:v.t,d:v.d,w:v.text+((S.vocals[i+1]&&S.vocals[i+1].line!==v.line)?'+':''),p:v.midi}))};
const mk=(id,type,ev,tuning)=>{const o={...base,id,type,name:type[0].toUpperCase()+type.slice(1),tuning,strings:tuning.length,notes:[],chordEvents:[]}; const names=[];
  for(const e of ev){const st=e.notes.map(n=>({s:n.s,f:n.f,sus:e.sus})); if(st.length>1){let c=names.indexOf(e.chord||'');if(c<0)c=names.push(e.chord||'')-1; o.chordEvents.push({t:e.t,chord:c,sus:e.sus,strings:st});} else o.notes.push({t:e.t,sus:e.sus,...st[0]});}
  o.chords=names.map(n=>({name:n,frets:[0,0,0,-1,-1,-1],fingers:[-1,-1,-1,-1,-1,-1]})); return o;};
const T=S.tuningOffsets, b=JSON.parse(fs.readFileSync(D+'bass.json')).map(n=>{const o=[28,33,38,43];let s=3;while(s&&o[s]>n.midi)s--;return{t:n.t,sus:n.sus,notes:[{s,f:n.midi-o[s]}]}});
const tabs={L:mk('L','lead',S.guitar,T),R:mk('R','rhythm',S.rhythm,T),B:mk('B','bass',b,[0,0,0,0])};
const arr=(id,type,n)=>({id,name:type[0].toUpperCase()+type.slice(1),type,manifest:'',tuning:id==='B'?[0,0,0,0]:T,tuningName:id==='B'?'E Standard':'Drop D',cents:0,capo:0,bonus:false,represent:true,notes:n,difficulty:.2});
exports.tab=a=>tabs[a]||tabs.L;
exports.song={id:'demo-song',path:'/nowhere/demo.psarc',fileName:'demo.psarc',fileSize:1,mtimeMs:1,multi:1,songKey:'Demo',title:S.title,titleSort:S.title,artist:S.artist,artistSort:S.artist,album:'Stagehand demo',albumSort:'x',year:1839,length:S.length,tempo:S.bpm,dlc:true,arrangements:[arr('L','lead',S.guitar.length),arr('R','rhythm',S.rhythm.length),arr('B','bass',b.length),{id:'V',name:'Vocals',type:'vocals',manifest:'',tuning:null,notes:0,bonus:false,represent:true}],tuning:'Drop D',tuningCents:null,bassTuning:null,capo:0,sections,official:false};
exports.S=S;
