from PIL import Image
import os
S='/home/claude/shots/stagehand2/'; O='/home/claude/website/shots/'
C={'scoring':(0,0,1600,1000),'karaoke':(0,0,1240,775),'scorecard':(0,30,1000,655),'songs':(200,40,1240,690),'coach':(200,40,1288,720),'progress':(200,40,1288,720),'pianolib':(190,40,1600,921),'jam':(330,300,1466,1000),
 'sheet':(0,0,1600,1000),'lessons':(200,50,1320,750),'repeater':(450,60,1570,760),'keys':(0,0,1600,1000),'stems':(0,0,1600,1000)}
for n,b in C.items():
    p=S+n+'.png'
    if os.path.exists(p):
        im=Image.open(p).convert('RGB'); k=im.width/1600; im=im.crop([int(v*k) for v in b]); im.thumbnail((1500,1500),Image.LANCZOS) if im.width>1500 else None; im.save(O+'sh-'+n+'.jpg',quality=93); print(n,im.size)
