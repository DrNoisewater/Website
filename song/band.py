# The band, from real recordings: two real electric guitars, a real bass and a real drum kit, each note one that somebody played (Karoryfer Samples, CC0).
# Writes clean guitar and bass signals for amp.mjs to put through Stagehand's amps, and the finished drums.
import json,os,re,glob,numpy as np,soundfile as sf
from functools import lru_cache
from scipy.signal import resample_poly,butter,sosfilt,sosfiltfilt
HERE=os.path.dirname(os.path.abspath(__file__)); LIB=os.environ['SAMPLES']; S=json.load(open(HERE+'/song.json')); SR=48000; N=int((S['length']+.4)*SR); B=60/S['bpm']
TUN=[m+o for m,o in zip([40,45,50,55,59,64],S.get('tuningOffsets',[0]*6))]
PC={'c':0,'db':1,'d':2,'eb':3,'e':4,'f':5,'gb':6,'g':7,'ab':8,'a':9,'bb':10,'b':11}
def midi(n): m=re.match(r'([a-g]b?)(\d)',n); return PC[m[1]]+12*(int(m[2])+1)
@lru_cache(None)
def load(f):
    x,sr=sf.read(f); x=x if x.ndim==1 else x.mean(1); x=resample_poly(x,320,147) if sr==44100 else resample_poly(x,2,1); return x.astype(np.float32)        # kept at 96 kHz so bends stay clean
def shelf(files): 
    o={}
    for f,(n,v) in files: o.setdefault(midi(n),{}).setdefault(v,[]).append(f)
    return o
EM=shelf((f,(b[0],{'p':0,'mp':1,'mf':2,'f':3}[b[1]])) for f in sorted(glob.glob(LIB+'/karoryfer.emilyguitar/notes/*.wav')) for b in [os.path.basename(f).split('_')])
SH=shelf((f,(b[0],int(b[1][2])-1)) for f in sorted(glob.glob(LIB+'/karoryfer.shinyguitar/Samples/electric/*_vl*_2.wav')) for b in [os.path.basename(f).split('_')])
BA=shelf((f,(b[1],{'p':0,'mp':1,'mf':2,'f':3}.get(b[2],2))) for f in sorted(glob.glob(LIB+'/karoryfer.black-and-blue-basses/Samples/darkblack/reg/*.wav')) for b in [os.path.basename(f).split('_')])
class Player:
    "picks a different recording each time, as a hand would"
    def __init__(s,lib,seed): s.lib=lib; s.r=np.random.default_rng(seed); s.last={}
    def note(s,m,vel,dur,mute=False,bend=0,vib=0,cents=2.5):
        k=min(s.lib,key=lambda q:(abs(q-m),q>m)); vs=s.lib[k]; v=min(vs,key=lambda q:abs(q-vel)); fs=[f for f in vs[v] if f!=s.last.get(k)] or vs[v]; f=fs[s.r.integers(len(fs))]; s.last[k]=f; x=load(f)
        n=int((dur+.06)*SR); t=np.arange(n)/SR; semi=np.full(n,m-k+s.r.normal(0,cents)/100)
        if bend: semi+=bend*np.clip((t-.05)/.11,0,1)**1.5*(3-2*np.clip((t-.05)/.11,0,1)**.5)/1.0 if False else bend*(lambda u:u*u*(3-2*u))(np.clip((t-.05)/.13,0,1))
        if vib: semi+=vib*np.sin(2*np.pi*5.3*(t-.22))*np.clip((t-.22)/.3,0,1)
        pos=np.cumsum(2*2**(semi/12))-2; ok=pos<len(x)-2; i=np.minimum(pos.astype(int),len(x)-2); fr=pos-i; y=(x[i]*(1-fr)+x[i+1]*fr)*ok
        if mute: # the heel of the hand on the bridge: a short thud, and the ring gone
            lo=sosfilt(butter(2,650,fs=SR,output='sos'),y); mid=sosfilt(butter(2,[650,3200],'bp',fs=SR,output='sos'),y); y=lo*np.exp(-t/.11)*1.15+mid*np.exp(-t/.028)*.95
        rel=int(.05*SR if not mute else .02*SR); y[-rel:]*=np.linspace(1,0,rel)**2; return y
def take(events,lib,seed,late=0.,jit=.004,lead=False,level=1.):
    P=Player(lib,seed); r=P.r; ch=[np.zeros(N+SR) for _ in range(6)]; up=False; lastt=-1
    for j,e in enumerate(sorted(events,key=lambda e:e['t'])):
        t=max(0,e['t']+late+r.normal(0,jit)); up=(not up) if e['t']-lastt<.13 else False; lastt=e['t']; ns=e['notes']; ns=ns[::-1] if up else ns
        acc=e.get('accent'); mute=e.get('palmMute'); vel=3 if acc else 2; g=(1. if acc else .8)*(.86 if up else 1)*r.uniform(.93,1.05)*level
        for k,n in enumerate(ns):
            st=t+k*(.0045 if len(ns)>1 else 0)*r.uniform(.8,1.3); a=int(st*SR); d=e['sus']
            y=P.note(TUN[n['s']]+n['f'],vel,d+.02,mute,e.get('bend',0),vib=.16 if lead and d>.55 else 0)*g*(.9 if k else 1)
            c=ch[n['s']]; f=min(240,a); c[a-f:a]*=np.linspace(1,0,f) if f else 1; c[a:]=0; z=min(len(c),a+len(y)); c[a:z]+=y[:z-a]
    return sum(ch)[:N]
C=10*4*B-.02
riff=[e for e in S['guitar'] if e['t']<C]; tune=[e for e in S['guitar'] if e['t']>=C]; back=riff+S['rhythm']
out=lambda n,x: sf.write(f'{HERE}/di-{n}.wav',np.clip(x/np.abs(x).max()*.8,-1,1),SR,subtype='FLOAT')
if __name__=='__main__':
    out('left',take(back,EM,1)); out('right',take(back,SH,2,late=.003)); out('lead',take(tune,SH,3,late=.004,jit=.005,lead=True)); out('lead2',take(tune,EM,4,late=.006,jit=.006,lead=True))
    # bass: locked to the kick, eighths on the roots
    P=Player(BA,5); root={'D':38,'C':36,'F':41,'G':43}; bs=np.zeros(N+SR); L=len(S['chords'])-1
    for bar,c in enumerate(S['chords']):
        for i in range(1 if bar==L else 8):
            k=c
            if bar in(7,15) and i>=4: k='G'
            if bar<2: k=['D','D','D','F','D','G','F','C' if bar else 'F'][i]
            m=root[k]; t=bar*4*B+i*B/2+P.r.normal(0,.003); a=int(max(0,t)*SR); d=2.4 if bar==L else B/2*.94
            y=P.note(m if m>=min(BA) else m+12,3 if i%2==0 else 2,d)*(1 if i%2==0 else .85); f=min(200,a); bs[a-f:a]*=np.linspace(1,0,f) if f else 1; bs[a:]=0; z=min(len(bs),a+len(y)); bs[a:z]+=y[:z-a]
    out('bass',bs[:N])
    # drums: a big old kit, every microphone mixed here
    D=LIB+'/karoryfer.big-rusty-drums/Samples/'; r=np.random.default_rng(7); kit=np.zeros((N+3*SR,2)); room=np.zeros(N+3*SR); last={}
    MIC={'kick':(1.,0,0.),'sn':(.12,0,.1),'cl':(.35,0,.2),'oh':(.75,0,1.),'top':(.95,0,.2),'btm':(.35,0,.1)}
    @lru_cache(None)
    def dr(f):
        x,sr=sf.read(f); x=x if x.ndim==2 else np.repeat(x[:,None],2,1); return resample_poly(x,160,147,axis=0) if sr==44100 else x
    def hit(p,t,v,g=1.,pan=0.):
        base=D+p; mics=[d for d in os.listdir(base) if os.path.isdir(base+'/'+d)]; names=sorted({os.path.basename(f) for f in glob.glob(base+'/'+mics[0]+'/*')}); vl=sorted({int(re.search(r'vl(\d+)',n)[1]) for n in names})
        want=vl[int(np.clip(round(v*(len(vl)-1)+r.normal(0,.25)),0,len(vl)-1))]; c=[n for n in names if f'vl{want}_' in n and n!=last.get((p,want))]; n=c[r.integers(len(c))]; last[(p,want)]=n
        a=int(max(0,t+r.normal(0,.003))*SR)
        for m in mics:
            if not os.path.exists(f'{base}/{m}/{n}'): continue
            x=dr(f'{base}/{m}/{n}'); w,_,rm=MIC.get(m,(.3,0,.2)); z=min(len(kit),a+len(x)); y=x[:z-a]; lr=np.array([1-max(0,pan),1+min(0,pan)]); kit[a:z]+=y*w*g*lr; room[a:z]+=y.mean(1)*rm*g
    K,SN,RIM,HH,HO,OP,CR,RD='kick_24/kick','snare_14/center','snare_14/rimshot','hihat_14/lc','hihat_14/ho','hihat_14/open','crash_17/cr','ride_22/'+sorted(os.listdir(D+'ride_22'))[0]
    q=B/4
    for bar in range(L+1):
        t0=bar*4*B
        if bar==L: hit(K,t0,1); hit(RIM,t0,1); hit(CR,t0,1,1,.4); continue
        ch=bar>=10; fill=bar in(1,9,17)
        if bar<2:
            for s in (0,6,10,12)+((14,) if bar else ()): hit(K,t0+s*q,1); hit(RIM,t0+s*q,.9); 
            hit(CR,t0,1,.9,.4)
            for s in (2,3,4,5,8,9): hit(K,t0+s*q,.65)
            for s in range(0,16,4): hit(HO,t0+s*q,.7,.7,-.4)
            if not bar: continue
        for s in range(16):
            t=t0+s*q
            if bar<2 and s<12: continue
            if fill and s>=8:
                if bar>=2 or s>=12: hit((SN,SN,'tom_14/'+('center'),'tom_15/center')[0 if s<10 else 2 if s<12 else 3] if s<14 else 'tom_18/center',t,.75+.03*(s-8)); 
                if s%4==0: hit(K,t,.9)
                continue
            if bar<2: continue
            if s in ((0,3,6,8,10,11) if ch else (0,2,3,6,8,10,11,14)): hit(K,t,.95 if s%4==0 else .75)
            if s in (4,12): hit(RIM if ch else SN,t+.002,1 if ch else .95)
            if s in (7,9) and not ch and bar%2: hit(SN,t,.12,.8)
            if ch and s%4==0: hit(CR if s%8==0 else HO,t,.62 if s%8==0 else .8,.55,.35 if s%8==0 else -.35)
            elif not ch and s%2==0: hit(HO if s%4==0 else HH,t,.72 if s%4==0 else .5,.85,-.4)
        if bar in(2,6,10,14): hit(CR,t0,.95,.8,.4)
    # a real room is short and bright; glue it all with a little squash
    n=int(.55*SR); ir=r.standard_normal((n,2))*np.exp(-np.arange(n)/SR*11)[:,None]; ir=sosfilt(butter(2,[180,6500],'bp',fs=SR,output='sos'),ir,axis=0)
    from scipy.signal import fftconvolve
    wet=np.stack([fftconvolve(room,ir[:,c])[:len(room)] for c in(0,1)],1); wet*=np.sqrt((kit**2).mean()/(wet**2).mean())*.32
    x=kit+wet; x=sosfilt(butter(2,32,'hp',fs=SR,output='sos'),x,axis=0); e=np.sqrt(sosfilt(butter(1,18,fs=SR,output='sos'),(x**2).mean(1)).clip(1e-9)); th=np.sqrt((x**2).mean())*1.1; sq=x*np.minimum(1,(th/e)**.75)[:,None]
    x=x+sq*.7; x=np.tanh(x/np.abs(x).max()*1.9); sf.write(HERE+'/drums.wav',(x/np.abs(x).max()*.95)[:N],SR); print('band ready')
