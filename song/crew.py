# The singers: natural voices (Kokoro, Apache 2.0) say each line, then the line is stretched to the beat and moved onto the tune
# with its own breaths, consonants and slides kept, so it sings instead of beeping. A crew of eight joins in on the answers.
import os,json,glob,sys,numpy as np,soundfile as sf,parselmouth
from parselmouth.praat import call
from scipy.signal import resample_poly,butter,sosfilt,fftconvolve
from scipy.ndimage import gaussian_filter1d
HERE=os.path.dirname(os.path.abspath(__file__)); D=os.environ['KOKORO']+'/'; S=json.load(open(HERE+'/song.json')); SR=48000; N=int((S['length']+.4)*SR)
WORDS=['what shall we do with the drunken sailor']*3+['early in the morning']+['way hey and up she rises']*3+['early in the morning']
SAY=['What shall we do with the drunken sailor?','What shall we do with the drunken sailor?!','What SHALL we do with the drunken sailor!','Early in the morning!','Way, hey, and up she rises!','Way hey, and up she rises!','Way, hey! And up she rises!','Early in the morning!']
VOW={'AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW'}
ID=dict(adam=11,echo=12,eric=13,fenrir=14,liam=15,michael=16,onyx=17,puck=18,daniel=24,fable=25,george=26,lewis=27)
_t=None
def tts():
    global _t
    if _t is None:
        import sherpa_onnx as s; _t=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=D+'model.onnx',voices=D+'voices.bin',tokens=D+'tokens.txt',data_dir=D+'espeak-ng-data',dict_dir=D+'dict',lexicon=D+'lexicon-gb-en.txt,'+D+'lexicon-zh.txt'),num_threads=2)))
    return _t
from pocketsphinx import Decoder
_d=None
def phones(x,sr,words):
    global _d
    y=resample_poly(x,2,3) if sr==24000 else x; pcm=(np.clip(y/np.abs(y).max()*.8,-1,1)*32767).astype(np.int16).tobytes()
    _d=_d or Decoder(lm=None,loglevel='FATAL'); d=_d; d.set_align_text(words); d.start_utt(); d.process_raw(pcm,full_utt=True); d.end_utt()
    d.set_alignment(); d.start_utt(); d.process_raw(pcm,full_utt=True); d.end_utt()
    return [(p.name,p.start*.01,(p.start+p.duration)*.01) for w in d.get_alignment() for p in w if p.name not in('SIL','+SPN+','+NSN+')]
def line(voice,i,speed):
    os.makedirs('/tmp/song-lines',exist_ok=True); f=f'/tmp/song-lines/{voice}-{i}-{speed}.npz'
    if os.path.exists(f): z=np.load(f,allow_pickle=True); return z['x'],[tuple(p) for p in z['p'].tolist()]
    a=tts().generate(SAY[i],sid=ID[voice],speed=speed); x=np.array(a.samples,np.float64); p=phones(x,a.sample_rate,WORDS[i]); np.savez(f,x=x,p=np.array(p,dtype=object)); return x,p
def sing(voice,i,octave=0,speed=.9,seed=0,late=0.,loose=.12,fall=0.,vib=.3):
    r=np.random.default_rng(seed*97+i); x,ph=line(voice,i,speed); sr=24000; notes=[v for v in S['vocals'] if v['line']==i]; V=[(k,a,b) for k,(n,a,b) in enumerate(ph) if n.rstrip('012') in VOW]
    if len(V)!=len(notes): raise ValueError(f'{voice} line {i}: {len(V)} vowels, {len(notes)} notes')
    # anchors: every vowel lands on its note, consonants keep close to their own length and come before the beat
    src=[ph[0][1]]; t0=notes[0]['t']; lead=min(.16,V[0][1]-ph[0][1]); dst=[t0-lead]; T=[n['t']+r.normal(0,.007)+late for n in notes]
    for j,(k,a,b) in enumerate(V):
        end=T[j+1] if j+1<len(V) else notes[j]['t']+notes[j]['d']+late; nxt=V[j+1][1] if j+1<len(V) else ph[-1][2]; c=nxt-b; c2=min(c*1.05,.46*(end-T[j])) if j+1<len(V) else min(c,.16)
        for q,w in ((a,T[j]),(b,end-c2)): 
            if q>src[-1]+.004: src.append(q); dst.append(max(w,dst[-1]+.012))
    src.append(ph[-1][2]); dst.append(max(dst[-1]+.02,notes[-1]['t']+notes[-1]['d']+late)); src=np.array(src); dst=np.array(dst); keep=np.r_[True,np.diff(src)>.003]; src,dst=src[keep],dst[keep]
    snd=parselmouth.Sound(x,sr); man=call(snd,'To Manipulation',.005,65,420); dur=call('Create DurationTier','d',0,len(x)/sr)
    for a,b,c,d in zip(src[:-1],src[1:],dst[:-1],dst[1:]): k=float(np.clip((d-c)/(b-a),.12,9)); call(dur,'Add point',a+1e-4,k); call(dur,'Add point',b-1e-4,k)
    call(dur,'Add point',max(0,src[0]-1e-4),1.); call(dur,'Add point',min(len(x)/sr,src[-1]+1e-4),1.)
    # the tune, sung by a person: slides between notes, a scoop into the first, a little drift, vibrato only on long notes
    g=np.arange(dst[0]-.05,dst[-1]+.05,.004); m=np.zeros(len(g)); 
    for j,n in enumerate(notes): m[g>=T[j]-.03]=n['midi']
    m[g<T[0]-.03]=notes[0]['midi']-1.4; m=gaussian_filter1d(m,7); m+=gaussian_filter1d(r.standard_normal(len(g)),22)*loose*6.5; m+=gaussian_filter1d(r.standard_normal(len(g)),3)*loose*.9
    for j,n in enumerate(notes):
        u=g-T[j]; on=(u>=0)&(u<n['d']); m[on]-=.5*np.exp(-u[on]/.05)*(1 if j%2==0 else .5)
        if n['d']>.5: m[on]+=vib*np.sin(2*np.pi*(5.2+r.normal(0,.3))*(u[on]-.22)+r.uniform(0,1))*np.clip((u[on]-.22)/.25,0,1)
    if fall: m-=fall*np.clip((g-(dst[-1]-.13))/.13,0,1)**2
    pt=call('Create PitchTier','p',0,len(x)/sr); s=np.interp(g,dst,src); last=-1
    for q,v in zip(s,m):
        if q>last+.0015: call(pt,'Add point',float(q),float(440*2**((v+octave-69)/12))); last=q
    call([pt,man],'Replace pitch tier'); call([dur,man],'Replace duration tier'); y=call(man,'Get resynthesis (overlap-add)').values[0]
    y=resample_poly(y,2,1); a=int((dst[0]-src[0])*SR); out=np.zeros(N)  # before the first anchor nothing is stretched
    st=max(0,-a); a=max(0,a); y=y[st:]; z=min(N,a+len(y)); out[a:z]=y[:z-a]; f=np.clip((np.arange(N)/SR-dst[0]+.03)/.02,0,1)*np.clip((dst[-1]+.1-np.arange(N)/SR)/.08,0,1); return out*f
def level(x): e=x[np.abs(x)>1e-4]; return x/np.sqrt(np.mean(np.sort(e**2)[len(e)//2:]))
if __name__=='__main__':
    from scipy.signal import fftconvolve
    hp=lambda x,f: sosfilt(butter(2,f,'hp',fs=SR,output='sos'),x,axis=0); band=lambda x,a,b: sosfilt(butter(2,[a,b],'bp',fs=SR,output='sos'),x,axis=0)
    def press(x,amt=.6): e=np.sqrt(sosfilt(butter(1,12,fs=SR,output='sos'),x**2).clip(1e-8)); return x*np.minimum(3,(1/e.clip(.15))**amt)
    man=level(sum(sing('george',i,speed=.9,seed=1) for i in range(8))); man=press(man); man=man+band(man,2200,6000)*.35; man=np.tanh(man*.55)/.55
    # the crew answers: lines 3 to 7, eight men who are never quite together
    CREW=[('fenrir',0,-.75,.9),('eric',0,.7,.95),('michael',0,-.4,1.),('adam',0,.45,.92),('puck',0,-.15,.88),('daniel',0,.95,1.),('liam',0,-.95,.95),('lewis',-12,.1,1.)]
    gang=np.zeros((N,2)); rng=np.random.default_rng(4)
    for k,(v,o,p,sp) in enumerate(CREW):
        x=np.zeros(N)
        for i in range(3,8):
            if o and i in(3,7): continue        # too low for him
            try: x+=sing(v,i,o,sp,seed=10+k,late=float(rng.normal(.012,.012)),loose=.24,fall=1.4,vib=.12)
            except ValueError as e: print('left out:',e)
        x=press(level(x),.4)*(.6 if o else 1); q=(p+1)*np.pi/4; gang+=np.stack([x*np.cos(q),x*np.sin(q)],1)
    gang=hp(gang,130); gang/=np.sqrt(np.mean(np.sort((gang**2).mean(1))[-int(12*SR):]))
    # one wooden room for all of them
    n=int(.9*SR); ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*7)[:,None]; ir=band(ir,250,5200); ir/=np.sqrt((ir**2).sum(0)); ir=np.concatenate([np.zeros((int(.014*SR),2)),ir])
    man2=np.stack([man,man],1); wet=lambda x,g: x+np.stack([fftconvolve(x.mean(1),ir[:,c])[:N] for c in(0,1)],1)*g
    man2/=np.sqrt(np.mean(np.sort((man2**2).mean(1))[-int(12*SR):])); Y=wet(hp(man2,95),.16)*1.+wet(gang,.28)*.8; Y=Y/np.abs(Y).max()*.95; sf.write(HERE+'/voice.wav',Y,SR); print('singers ready')
