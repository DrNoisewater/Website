from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
import json
S=json.load(open('sizes.json'))
ids=['whale','ant','blood','dna','atom']
for fmt in 'ws':
    for i in ids:
        a=Image.open(f'lab{fmt}_{i}.png').convert('RGB')
        if i=='atom': a=ImageEnhance.Contrast(ImageEnhance.Brightness(a).enhance(1.3)).enhance(1.15)
        a=a.convert('RGBA'); w,h=a.size; m=int(min(w,h)*.08)
        mask=Image.new('L',(w,h),0); ImageDraw.Draw(mask).rounded_rectangle([m,m,w-m,h-m],radius=m*3,fill=255)
        a.putalpha(mask.filter(ImageFilter.GaussianBlur(m*.45))); a.save(f'mg/assets/wonder/{fmt}_{i}.webp',quality=94)
open('mg/js/wonders.js','a').write('''
;(function(){const L=window.MG.WONDERS,by=id=>L.find(w=>w.id===id),S=%s,fmt=innerWidth>820?'w':'s';
const P=['milkyway','solar','sun','earth','everest'].map(by);
by('sun').src='assets/wonder/hi/sun.webp';delete by('sun').hi;by('everest').fit='whole';by('earth').grow=1.1;by('everest').grow=1;
for(const id of ['whale','ant','blood','dna','atom'])P.push({id:'x_'+id,src:'assets/wonder/'+fmt+'_'+id+'.webp',part:'tiny',name:'',m:1,w:S[fmt+id],px:fmt==='w'?[3200,1400]:[1600,2000],fit:'fill',lab2:1,real:'art',size:'',cap:'',more:'',credit:''});
P.forEach(w=>{delete w.at;w.hold=12;w.tile=0;});
L.length=0;L.push(...P);})();
''' % json.dumps(S))
s=open('mg/js/voyage.js').read()
def rep(a,b):
    global s
    assert a in s,a; s=s.replace(a,b,1)
rep("function rest(i){const w=WS[i],a=asp(w),wide=W>820,g=w.grow||1;","function rest(i){const w=WS[i],a=asp(w),wide=W>820,g=w.grow||1;\n  if(w.lab2)return{k:1.07*Math.max(W/w.w,H/(w.w*a)),ax:.5,ay:.5,o:[0,0]};")
rep("const room=wide?.8:.56;return{k:Math.min(W*(wide?.62:.94)/w.w,H*room/(w.w*a))*g,ax:wide?.58:.5,ay:wide?.47:.36,o:[0,0]}}","return{k:Math.min(W*(wide?.7:.9)/w.w,H*.74/(w.w*a))*g,ax:.5,ay:.5,o:[0,0]}}")
rep("iOf('astronaut')","2")
rep("c.fillText(p[0],px+R+7,py+4.5);","")
open('mg/js/voyage.js','w').write(s)
from PIL import Image, ImageDraw, ImageFilter, ImageChops
a=Image.open('/home/user/drnoisewater/magnitude/assets/wonder/everest.webp').convert('RGBA'); w,h=a.size
m=Image.new('L',(w,h),0); ImageDraw.Draw(m).ellipse([w*.03,h*.03,w*.97,h*1.02],fill=255)
a.putalpha(ImageChops.multiply(a.getchannel('A'),m.filter(ImageFilter.GaussianBlur(min(w,h)*.07))))
a.save('mg/assets/wonder/everest.webp',quality=93)
