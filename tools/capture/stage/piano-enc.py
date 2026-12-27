"""piano-enc.py FRAMES_DIR NAME MAX_BYTES HEIGHT BOTTOM: enc.py's loop cross-fade and poster, at 30 frames a second.
The frames are filmed taller than the film and cut to HEIGHT rows ending at row BOTTOM, so it ends just under the keys."""
import sys, glob, os, subprocess, shutil
from PIL import Image
src, name, lim, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
bottom = int(sys.argv[5])
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/img/stage')
fs = sorted(glob.glob(src + '/*.jpg')); tmp = src + '_x'; shutil.rmtree(tmp, ignore_errors=True); os.mkdir(tmp)
def cut(f): im = Image.open(f).convert('RGB'); return im.crop((0, bottom - h, im.width, bottom))
first = cut(fs[0]); n = 14
for i, f in enumerate(fs):
    k = i - (len(fs) - n); im = cut(f)
    if k >= 0:
        a = (k + 1) / (n + 1); im = Image.blend(im, first, a * a * (3 - 2 * a))
    im.save(f'{tmp}/{i:04d}.jpg', quality=95)
mp4 = f'{out}/{name}.mp4'; crf = 20
while True:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', tmp + '/%04d.jpg', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', mp4], check=True)
    if os.path.getsize(mp4) <= lim: break
    crf += 1
first.save(f'{out}/{name}.webp', quality=85)
print(name, first.size, os.path.getsize(mp4), len(fs) / 30, 'crf', crf)
shutil.rmtree(tmp)
