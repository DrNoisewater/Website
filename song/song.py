# "Drunken Sailor" (traditional, sung since the 1830s), hard-rock arrangement for the Stagehand demo. 150 bpm, D minor, drop D.
import json,os
B=.4; BAR=4*B; END=18*BAR+2.6
at=lambda bar,beat=1:(bar-1)*BAR+(beat-1)*B
chords=['D','D', 'D','D','C','C','D','F','C','D', 'D','D','C','C','D','F','C','D', 'D']      # bars 1..19
PC={'D':[(0,0),(1,0),(2,0)],'F':[(0,3),(1,3),(2,3)],'G':[(0,5),(1,5),(2,5)],'C':[(1,3),(2,5),(3,5)],'A':[(0,7),(1,7),(2,7)],'Eb':[(0,1),(1,1),(2,1)]}
OPEN={'D':(0,0),'C':(1,3),'F':(0,3)}
g=[];rh=[]
E8=B/2;S16=B/4
def ch(out,bar,beat,c,d,**k): out.append(dict(t=round(at(bar,beat),4),sus=round(d,4),chord=c+'5',notes=[dict(s=s,f=f) for s,f in PC[c]],**k))
def nt(out,bar,beat,s,f,d,**k): out.append(dict(t=round(at(bar,beat),4),sus=round(d,4),notes=[dict(s=s,f=f)],**k))
def mute(out,bar,beat,c,n=2):
    s,f=OPEN[c]
    for i in range(n): nt(out,bar,beat+i*.25,s,f,S16*.8,palmMute=True)
def gallop(out,bar,c,tail=None):
    "accent, then two quick mutes: the gallop"
    for b in (1,2,3,4):
        if tail and b>=3: break
        ch(out,bar,b,c,E8*.9,accent=True); mute(out,bar,b+.5,c)
    if tail:
        for i,(s,f,*x) in enumerate(tail): nt(out,bar,3+i*.5,s,f,E8*.92,**(x[0] if x else {}))
def riff(out,bar,end=False):
    ch(out,bar,1,'D',E8*.9,accent=True); mute(out,bar,1.5,'D'); mute(out,bar,2,'D',2)
    ch(out,bar,2.5,'F',E8*.9,accent=True); mute(out,bar,3,'D',2)
    ch(out,bar,3.5,'G',E8*.9,accent=True)
    if end: ch(out,bar,4,'F',E8*.9,accent=True); ch(out,bar,4.5,'C',E8*.9,accent=True)
    else: ch(out,bar,4,'F',B*.9,accent=True)
riff(g,1); riff(g,2,True)
fillD=[(3,7),(4,6),(4,8),(4,6)]; fillC=[(3,5),(4,5),(4,8),(4,5)]
gallop(g,3,'D'); gallop(g,4,'D',fillD); gallop(g,5,'C'); gallop(g,6,'C',fillC); gallop(g,7,'D')
ch(g,8,1,'F',B*.95,accent=True); ch(g,8,2,'F',B*.95,accent=True); ch(g,8,3,'G',B*.95,accent=True); ch(g,8,4,'G',B*.95,accent=True)
ch(g,9,1,'C',B*.95,accent=True); ch(g,9,2,'C',B*.95,accent=True); ch(g,9,3,'C',E8*.9,accent=True); mute(g,9,3.5,'C'); ch(g,9,4,'C',E8*.9,accent=True); mute(g,9,4.5,'C')
ch(g,10,1,'D',B*.9,accent=True)
for i,(s,f) in enumerate([(3,7),(4,6),(4,8),(4,10),(5,8),(5,10)]): nt(g,10,2+i*.5,s,f,E8*.93,accent=i==5)
# chorus: the lead takes the tune, in thirds where it holds
def two(bar,beat,a,b,d,**k): g.append(dict(t=round(at(bar,beat),4),sus=round(d,4),notes=[dict(s=a[0],f=a[1]),dict(s=b[0],f=b[1])],accent=True,**k))
for bar in (11,15):
    nt(g,bar,1,4,8,B*1.9,bend=2,accent=True); nt(g,bar,3,5,5,B*.93); nt(g,bar,4,5,5,B*.93)
for s,f,b in [(5,5,1),(3,7,2),(4,6,3),(5,5,4)]: nt(g,12,b,s,f,B*.93,accent=b in(1,4))
nt(g,13,1,5,3,B*1.9,accent=True); nt(g,13,3,4,8,B*.93); nt(g,13,4,4,8,B*.93)
for s,f,b in [(4,8,1),(3,5,2),(4,5,3),(4,8,4)]: nt(g,14,b,s,f,B*.93,accent=b in(1,4))
for s,f,b in [(5,5,1),(5,7,2),(5,8,3),(5,10,4)]: nt(g,16,b,s,f,B*.93,accent=True)
two(17,1,(4,10),(5,8),B*.95); two(17,2,(4,6),(5,5),B*.95); two(17,3,(3,9),(4,8),B*.95); two(17,4,(3,5),(4,5),B*.95)
for i,(s,f) in enumerate([(5,10),(5,8),(5,5),(4,8),(4,6),(3,7),(2,7),(2,5)]): nt(g,18,1+i*.5,s,f,E8*.93,accent=i%2==0)
last=dict(t=round(at(19),4),sus=2.4,chord='D5',accent=True,notes=[dict(s=0,f=0),dict(s=1,f=0),dict(s=2,f=0),dict(s=3,f=2),dict(s=4,f=3)]); g.append(last)
# second guitar under the lead (heard, not on the highway)
for bar in range(11,18):
    c=chords[bar-1]
    if bar==16:
        for b,x in ((1,'F'),(3,'G')): ch(rh,bar,b,x,B*1.92,accent=True)
    else:
        ch(rh,bar,1,c,B*1.4,accent=True); mute(rh,bar,2.5,c); ch(rh,bar,3,c,B*1.4,accent=True); mute(rh,bar,4.5,c)
ch(rh,18,1,'D',B*.95,accent=True); ch(rh,18,2,'D',B*.95,accent=True); ch(rh,18,3,'F',B*.95,accent=True); ch(rh,18,4,'C',B*.95,accent=True)
rh.append(dict(last))
# vocal: (bar, beat, beats, midi, text); '-' joins to the next syllable
M=[]
def ask(b,m,tail): M.extend([(b,x,d,m,w) for x,d,w in [(1,1,'What'),(2,.5,'shall'),(2.5,.5,'we'),(3,1,'do'),(4,.5,'with'),(4.5,.5,'the')]]+[(b+1,i+1,1,n,w) for i,(n,w) in enumerate(zip(tail,['drunk-','en','sail-','or']))])
def hay(b,m,tail): M.extend([(b,1,2,m,'Way'),(b,3,1,m,'hay'),(b,4,1,m,'and')]+[(b+1,i+1,1,n,w) for i,(n,w) in enumerate(zip(tail,['up','she','ris-','es']))])
def early(b,d): M.extend([(b,1,1,60,'Ear-'),(b,2,1,57,'ly'),(b,3,1,55,'in'),(b,4,1,52,'the'),(b+1,1,1.5,50,'morn-'),(b+1,2.5,d,50,'ing')])
T1,T2,T3=[57,50,53,57],[55,48,52,55],[57,59,60,62]
ask(3,57,T1); ask(5,55,T2); ask(7,57,T3); early(9,1.8)
hay(11,57,T1); hay(13,55,T2); hay(15,57,T3); early(17,2.2)
voc=[dict(t=round(at(b,x),4),d=round(n*B*.96,4),midi=m,text=w,line=0) for b,x,n,m,w in M]
cuts=[at(5),at(7),at(9),at(11),at(13),at(15),at(17)]
for v in voc: v['line']=sum(v['t']>=c-.001 for c in cuts)
# piano: tune in octaves over driving left-hand octaves, with runs in the gaps
R=[];L=[]
def r(t,d,m,v=.74): R.append(dict(t=round(t,4),d=round(d,4),midi=m,vel=v))
def l(t,d,m,v=.62): L.append(dict(t=round(t,4),d=round(d,4),midi=m,vel=v))
RT={'D':38,'C':36,'F':41,'G':43}; TRI={'D':[62,65,69],'C':[60,64,67],'F':[60,65,69],'G':[59,62,67]}
for bar in (1,2):
    for b,c in [(1,'D'),(2.5,'F'),(3.5,'G'),(4,'F')]+([(4.5,'C')] if bar==2 else []):
        for m in TRI[c]: r(at(bar,b),E8*.9,m+12,.8)
        r(at(bar,b),E8*.9,TRI[c][0],.7)
for v in voc:
    m=v['midi']+12; hold=v['d']*.95; chor=v['t']>=at(11)-.01
    r(v['t'],hold,m,.86)
    if chor or v['d']>B*.9: r(v['t'],hold,m+12,.7)
    if chor and v['d']>B*.9:
        c=chords[int((v['t']+.01)//BAR)]; k=[x for x in TRI[c]+[y+12 for y in TRI[c]] if m<x<m+12]
        for x in k[:1]: r(v['t'],hold,x,.55)
for i,m in enumerate([74,77,79,81,84,86]): r(at(10,2+i*.5)+(0),E8*.95,m,.7+.03*i)
R[:]=[n for n in R if not (at(10,2.4)<n['t']<at(10,4.9) and n['midi'] in(62,) )]
for i,m in enumerate([86,84,81,79,77,74,69,67]): r(at(18,1+i*.5),E8*.95,m+(12 if i<4 else 0),.72)
for bar in range(1,19):
    c=chords[bar-1]
    for i in range(8):
        b=1+i*.5; cc=c
        if bar in(8,16) and b>=3: cc='G'
        if bar==2 and b>=4: cc='F' if b<4.5 else 'C'
        lo=RT[cc]
        if bar>=11 or bar<3: l(at(bar,b),E8*.85,lo if i%2==0 else lo+12,.78 if i%2==0 else .6); (l(at(bar,b),E8*.85,lo-12,.66) if i%4==0 and lo-12>=24 else 0)
        elif i%2==0: l(at(bar,b),E8*.85,lo,.76)
        else:
            for x in (lo+7,lo+12): l(at(bar,b),E8*.7,x,.5)
for m in (26,38,45): l(at(19),2.4,m,.88)
for m in (62,65,69,74,77,81,86): r(at(19),2.4,m,.88)
n=int(END/B)+1
song=dict(title='Drunken Sailor',artist='Traditional',album='Stagehand demo',year=1839,tuning='Drop D',tuningOffsets=[-2,0,0,0,0,0],bpm=150,length=round(END,3),
 beats=[dict(t=round(i*B,4),measure=(i//4+1 if i%4==0 else -1)) for i in range(n)],
 sections=[dict(name='Intro',t=0),dict(name='Verse',t=at(3)),dict(name='Chorus',t=at(11)),dict(name='Ending',t=at(19))],
 guitar=sorted(g,key=lambda x:x['t']),rhythm=sorted(rh,key=lambda x:x['t']),vocals=voc,piano=dict(right=sorted(R,key=lambda x:x['t']),left=sorted(L,key=lambda x:x['t'])),chords=chords)
# no key held twice at once
for h in ('right','left'):
    seen={}
    for x in song['piano'][h]:
        p=seen.get(x['midi'])
        if p and p['t']+p['d']>x['t']-.02:
            if abs(p['t']-x['t'])<.01: x['_drop']=1; continue
            p['d']=round(max(.05,x['t']-.03-p['t']),4)
        seen[x['midi']]=x
    song['piano'][h]=[x for x in song['piano'][h] if '_drop' not in x]
json.dump(song,open(os.path.dirname(os.path.abspath(__file__))+'/song.json','w'),indent=1); print(song['length'],len(g),len(rh),len(voc),len(R),len(L))
