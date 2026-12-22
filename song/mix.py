# Speaker cabinets (Stagehand's own recorded 4x12s), balance and the three finished mixes.
import json,os,subprocess,numpy as np,soundfile as sf
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
HERE=os.path.dirname(os.path.abspath(__file__)); SH=os.environ.get('STAGEHAND',HERE+'/../../Stagehand'); S=json.load(open(HERE+'/song.json')); SR=48000; N=int((S['length']+.4)*SR)
def get(f): 
    x,sr=sf.read(f); x=np.repeat(x[:,None],2,1) if x.ndim==1 else x; x=resample_poly(x,160,147,axis=0) if sr==44100 else x; y=np.zeros((N,2)); y[:min(N,len(x))]=x[:N]; return y
def ir(n): x,sr=sf.read(f'{SH}/src/renderer/data/cabs/{n}.wav'); x=x.mean(1) if x.ndim>1 else x; x=resample_poly(x,160,147); return x/np.sqrt((x**2).sum())
hp=lambda x,f,o=2: sosfilt(butter(o,f,'hp',fs=SR,output='sos'),x,axis=0); lp=lambda x,f,o=2: sosfilt(butter(o,f,fs=SR,output='sos'),x,axis=0)
def bell(x,f,db,q=1.):
    A=10**(db/40); w=2*np.pi*f/SR; al=np.sin(w)/2/q; b=[1+al*A,-2*np.cos(w),1-al*A]; a=[1+al/A,-2*np.cos(w),1-al/A]
    from scipy.signal import lfilter
    return lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0)
rms=lambda x: np.sqrt((x**2).mean()); unit=lambda x: x/np.sqrt(np.mean(np.sort((x**2).mean(1) if x.ndim>1 else x**2)[-len(x)//2:]))
def cab(name,box): x,_=sf.read(f'{HERE}/amp-{name}.wav'); y=np.zeros(N); y[:min(N,len(x))]=x[:N]; return fftconvolve(y,ir(box))[:N]
def pan(x,p): a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)],1)*1.414
rng=np.random.default_rng(3); n=int(.8*SR); hall=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*7.5)[:,None]; hall=lp(hp(hall,250),4800); hall/=np.sqrt((hall**2).sum(0)); hall=np.concatenate([np.zeros((int(.018*SR),2)),hall])
def space(x,g): m=x.mean(1); return x+np.stack([fftconvolve(m,hall[:,c])[:N] for c in (0,1)],1)*g
def guitar(x,k=1.):    # warm it up: more wood in the middle, less fizz on top
    x=bell(bell(bell(hp(x,90),720,5.5,.7),2300,-4.5*k,.8),3900,-6*k,.8); return lp(x,6200,2)
L=unit(guitar(cab("left","4x12_straight"),.4)); R=unit(guitar(cab('right','4x12_slant'))); rhythm=space(pan(L,-.82)+pan(R,.82),.12)
lead=unit(bell(guitar(cab('lead','4x12_slant')),1100,2.5,.9)); lead2=unit(guitar(cab('lead2','2x12_closed'))); q=int(60/S['bpm']*.75*SR)
echo=np.zeros((N,2)); echo[q:,1]+=lp(lead,2600)[:-q]*.2; echo[2*q:,0]+=lp(lead,2200)[:-2*q]*.1
lead=space(pan(lead,-.06)+pan(lead2,.3)*.42+echo,.18)
bass=pan(unit(bell(lp(hp(get(HERE+'/amp-bass.wav').mean(1),38),4200),850,2.)),0); drums=unit(get(HERE+'/drums.wav')); voice=unit(get(HERE+'/voice.wav')); piano=unit(get(HERE+'/piano.wav'))
C=int(10*4*60/S['bpm']*SR); duck=np.ones(N); duck[C:]=.78; duck=lp(duck-1,8,1)[:,None]+1    # the rhythm steps back when the lead comes in
def master(name,x):
    f=f'{HERE}/raw-{name}.wav'; sf.write(f,x/np.abs(x).max()*.9,SR,subtype='FLOAT'); E=S['length']
    subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-af',f'acompressor=threshold=-14dB:ratio=2:attack=25:release=160:makeup=1.5,alimiter=limit=0.93:attack=3:release=60,loudnorm=I=-14.5:TP=-1.2:LRA=9,afade=t=out:st={E-.9}:d=0.9,atrim=0:{E}','-ar','48000',f'{HERE}/mix-{name}.wav']); os.remove(f)
if __name__=='__main__':
    master('guitar',drums*.58+bass*.48+rhythm*.56*duck+lead*.74+voice*.4)
    master('sing',drums*.42+bass*.4+rhythm*.34*duck+lead*.16+voice*1.05)
    master('piano',drums*.34+bass*.36+piano*.85)
