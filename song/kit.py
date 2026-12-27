# The kit on the Drums page: every piece, hit softly and hit hard, from the same big old drums the demo song uses.
#   SAMPLES=/path/to/samples python3 song/kit.py    writes src/audio/kit/<piece>-<soft|hard>.mp3
# Only the recordings it names are read, so a blobless clone of karoryfer.big-rusty-drums is enough (git fetches each as it is asked for).
import os, re, subprocess, io, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/../src/audio/kit'; LIB = os.environ['SAMPLES'] + '/karoryfer.big-rusty-drums'
os.makedirs(OUT, exist_ok=True)
git = lambda *a: subprocess.run(['git', '-C', LIB, *a], check=True, capture_output=True).stdout
MIC = {'kick': 1., 'sn': .12, 'cl': .35, 'oh': .75, 'top': .95, 'btm': .35}      # how loud each microphone is in the mix
# piece: folder, seconds kept, loudness when hit hard
KIT = dict(kick=('kick_24/kick', .8, .95), snare=('snare_14/center', .8, .85), hat=('hihat_14/lc', .6, .42), tom1=('tom_14/center', 1.1, .75),
           tom2=('tom_15/center', 1.2, .78), floor=('tom_18/center', 1.4, .82), crash=('crash_17/cr', 2.6, .52), ride=('ride_22/rd', 2.2, .42))

def load(path):
    x, sr = sf.read(io.BytesIO(git('show', 'HEAD:' + path)), always_2d=True)
    x = x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, 1)
    return resample_poly(x, 147, 160, axis=0) if sr == 48000 else x

total = 0
for piece, (folder, secs, loud) in KIT.items():
    base = 'Samples/' + folder
    mics = [m.split('/')[-1] for m in git('ls-tree', '--name-only', 'HEAD', base + '/').decode().split()]
    names = [n.split('/')[-1] for n in git('ls-tree', '--name-only', 'HEAD', f'{base}/{mics[0]}/').decode().split()]
    vels = sorted({int(re.search(r'vl(\d+)', n)[1]) for n in names})
    for hardness, at, level in (('soft', .35, .55), ('hard', .85, 1.)):
        v = vels[round(at * (len(vels) - 1))]
        name = sorted(n for n in names if f'vl{v}_' in n)[0]
        parts = [load(f'{base}/{m}/{name}') * MIC.get(m, .3) for m in mics]
        x = np.zeros((max(map(len, parts)), 2))
        for p in parts: x[:len(p)] += p
        x = sosfilt(butter(2, 30, 'hp', fs=44100, output='sos'), x, axis=0)
        start = max(0, np.argmax(np.abs(x).max(1) > np.abs(x).max() * .04) - 44)      # it sounds the moment you touch it
        x = x[start:start + int(secs * 44100)]
        x = x / np.abs(x).max(); x = np.tanh(x * 1.4) / np.tanh(1.4) * loud * level   # a little squash, then the balance
        f = int(min(.5, secs * .4) * 44100); x[-f:] *= (np.linspace(1, 0, f) ** 2)[:, None]; x[:22] *= np.linspace(0, 1, 22)[:, None]
        sf.write(OUT + '/raw.wav', x, 44100, subtype='FLOAT')
        out = f'{OUT}/{piece}-{hardness}.mp3'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', OUT + '/raw.wav', '-c:a', 'libmp3lame', '-b:a', '112k', out], check=True)
        os.remove(OUT + '/raw.wav'); total += os.path.getsize(out)
print(len(KIT) * 2, 'hits,', total // 1024, 'KB')
