# The parts of the song on their own, all the same length, for the mixer on the page. Also a short lick for the pedal wall.
import json,os,subprocess,numpy as np,soundfile as sf,sys
import mix as m
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); SR=48000; E=m.S['length']; n=int(E*SR)
P=dict(guitar=m.rhythm*.5*m.duck+m.lead*.62,bass=m.bass*.46,drums=m.drums*.5,vocals=m.voice*.78,piano=m.piano*.4)
tot=sum(P.values())[:n]; g=.17/np.sqrt(np.mean(tot**2)); fade=np.clip((E-np.arange(n)/SR)/.6,0,1)[:,None]; peaks={}
for k,x in P.items():
    x=np.tanh(x[:n]*g*1.05)/1.05*fade; f=f'{OUT}/raw.wav'; sf.write(f,x,SR,subtype='FLOAT'); subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-ar','44100','-c:a','libmp3lame','-b:a','112k',f'{OUT}/stem-{k}.mp3'],check=True); os.remove(f)
    b=np.array_split(np.abs(x).max(1),150); q=np.array([np.sqrt(np.mean(c**2)) for c in b]); peaks[k]=[int(v) for v in np.round(99*(q/q.max())**.8)]
json.dump(dict(length=E,peaks=peaks),open(sys.argv[2],'w'),separators=(',',':'))
t=int(27.2*SR); lick=(m.lead*.8)[t:t+int(1.55*SR)]; lick=lick/np.abs(lick).max()*.8; lick*=np.clip((1.55-np.arange(len(lick))/SR)/.25,0,1)[:,None]; sf.write(f'{OUT}/raw.wav',lick,SR); subprocess.run(['ffmpeg','-y','-v','error','-i',f'{OUT}/raw.wav','-ar','44100','-ac','1','-c:a','libmp3lame','-b:a','96k',f'{OUT}/lick.mp3'],check=True); os.remove(f'{OUT}/raw.wav')
