"""The films' sound: the piano in front, the song's own drums and bass behind.
   python3 mix.py p-LEVEL.f32 DRUMS.wav BASS.wav OUT.wav FROM SECS STEMS_FROM
   FROM is the second of the song the sound starts at, STEMS_FROM the second the two stems start at."""
import sys, subprocess, numpy as np, soundfile as sf
piano, drums, bass, out = sys.argv[1:5]; start, secs, base = map(float, sys.argv[5:8]); SR = 48000; N = int(round(secs * SR))
def fit(x): y = np.zeros((N, 2)); y[:min(N, len(x))] = x[:N]; return y
def stem(f):
    x, sr = sf.read(f, always_2d=True); assert sr == SR
    i = int(round((start - base) * SR)); assert i >= 0 and i + N <= len(x) + SR // 100, 'the stems do not cover this stretch'
    return fit(x[i:] if x.shape[1] == 2 else np.repeat(x[i:], 2, 1))
unit = lambda x: x / np.sqrt(np.mean(np.sort((x ** 2).mean(1))[-len(x) // 2:]))
mix = unit(stem(drums)) * .34 + unit(stem(bass)) * .36 + unit(fit(np.fromfile(piano, np.float32).reshape(-1, 2))) * .85
raw = out + '.raw.wav'; sf.write(raw, mix / np.abs(mix).max() * .9, SR, subtype='FLOAT')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', f'acompressor=threshold=-14dB:ratio=2:attack=25:release=160:makeup=1.5,alimiter=limit=0.93:attack=3:release=60,loudnorm=I=-14.5:TP=-1.2:LRA=9,afade=t=in:d=0.3,afade=t=out:st={secs - .9}:d=0.9,atrim=0:{secs}', '-ar', '48000', out], check=True)
import os; os.remove(raw)
