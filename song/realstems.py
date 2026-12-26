# The mixer's five parts, cut from a real song's stems (Stagehand's stem engine: drums, bass, guitar,
# vocals, piano, other .wav, the whole song) and its drum chart. Needs numpy, soundfile and ffmpeg. From the repo root:
#   python song/realstems.py STEMS_DIR drums.json
# Takes 16 bars of "Discipline" from 188.884 s and writes src/audio/stem-*.mp3, content/stems.json and
# content/drums.json ([seconds, piece, hardness]). "other" goes in with the piano.
import json,os,subprocess,sys,tempfile,numpy as np,soundfile as sf
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR=44100
START,LENGTH=188.884,31.48
def load(k):
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'{sys.argv[1]}/{k}.wav','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).reshape(-1,2)[round(START*SR):round((START+LENGTH)*SR)]
P={k:load(k) for k in ('guitar','bass','drums','vocals','piano')}; P['piano']=P['piano']+load('other')
tot=sum(P.values()); n=len(tot); E=round(n/SR,2)
# one gain for all, so the parts still add up to the song; held down if anything would clip
g=min(.17/np.sqrt(np.mean(tot**2)),.97/max(np.abs(x).max() for x in (tot,*P.values())))
fade=np.clip((n-np.arange(n))/SR/.6,0,1)[:,None]; peaks={}
with tempfile.TemporaryDirectory() as tmp:
    for k,x in P.items():
        x=(x*g*fade).astype(np.float32); f=f'{tmp}/{k}.wav'; sf.write(f,x,SR,subtype='FLOAT')
        subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-c:a','libmp3lame','-b:a','112k',f'{ROOT}/src/audio/stem-{k}.mp3'],check=True)
        q=np.array([np.sqrt(np.mean(c**2)) for c in np.array_split(np.abs(x).max(1),150)]); peaks[k]=[int(v) for v in np.round(99*(q/q.max())**.8)]
json.dump(dict(length=E,peaks=peaks),open(f'{ROOT}/content/stems.json','w'),separators=(',',':'))
hits=sorted([round(h['t']-START,3),h['p'],h['v']] for h in json.load(open(sys.argv[2]))['notes'] if 0<=h['t']-START<LENGTH-.4)
json.dump(hits,open(f'{ROOT}/content/drums.json','w'),separators=(',',':'))
print(f'length {E}, gain {20*np.log10(g):+.1f} dB')
