from PIL import Image, ImageDraw, ImageFilter, ImageChops
import re
def feather(src,dst,f=.09):
    a=Image.open(src).convert('RGBA'); w,h=a.size; m=int(min(w,h)*f)
    mask=Image.new('L',(w,h),0); ImageDraw.Draw(mask).rounded_rectangle([m,m,w-m,h-m],radius=m*3,fill=255)
    mask=mask.filter(ImageFilter.GaussianBlur(m*.55)); a.putalpha(ImageChops.multiply(a.getchannel('A'),mask)); a.save(dst,quality=93)
for i in ['deepfield','whirlpool']: feather(f'mg/assets/wonder/{i}.webp',f'mg/assets/wonder/f_{i}.webp',.08)
for i in ['ant','blood','dna','atom']: feather(f'lab_{i}.png',f'mg/assets/wonder/f_{i}.webp',.14)
s=open('mg/js/voyage.js').read()
def rep(a,b):
    global s
    assert a in s,a; s=s.replace(a,b,1)
rep("function rest(i){const w=WS[i],a=asp(w),wide=W>820,g=w.grow||1;","function rest(i){const w=WS[i],a=asp(w),wide=W>820,g=w.grow||1;\n  if(w.lab2)return{k:Math.min(W/(w.w*.72),H/(w.w*a*.75)),ax:.5,ay:.43,o:[0,0]};")
rep("ay:wide||cover<=whole*most?.5:.38","ay:.44")
rep("const room=wide?.8:.56;return{k:Math.min(W*(wide?.62:.94)/w.w,H*room/(w.w*a))*g,ax:wide?.58:.5,ay:wide?.47:.36,o:[0,0]}}",
    "return{k:Math.min(W*(wide?.7:.92)/w.w,H*.6/(w.w*a))*g,ax:.5,ay:.42,o:[0,0]}}")
rep("iOf('astronaut')","2")
open('mg/js/voyage.js','w').write(s)
open('mg/js/wonders.js','a').write('''
;(function(){const L=window.MG.WONDERS,by=id=>L.find(w=>w.id===id);
const P=['cmb','deepfield','whirlpool','earth'].map(by);
for(const id of ['deepfield','whirlpool'])by(id).src='assets/wonder/f_'+id+'.webp';
delete by('deepfield').hi;delete by('whirlpool').hi;
by('cmb').grow=1.2;
const base=by('cmb');
for(const id of ['ant','blood','dna','atom'])P.push({id:'f_'+id,part:'tiny',name:'',m:1,w:1,px:[2400,2100],fit:'fill',lab2:1,real:'art',size:'',cap:'',more:'',credit:''});
P.forEach((w,i)=>{w.w=Math.pow(13,7-i);delete w.at;});
L.length=0;L.push(...P);})();
''')
h=open('mg/index.html').read().replace('</head>','<style>body>*:not(#sky){display:none!important}</style></head>')
open('mg/index.html','w').write(h)
