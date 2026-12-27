#!/usr/bin/env python3
"""loop.py FRAMES_DIR NAME MAX_BYTES : src/img/stage/NAME.mp4 (30 a second, the end fading into the start) and NAME.webp."""
import glob, os, shutil, subprocess, sys
from PIL import Image
src, name, limit = sys.argv[1], sys.argv[2], int(sys.argv[3])
out = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../../src/img/stage'))
fs = sorted(glob.glob(src + '/*.jpg')); tmp = src + '_x'; shutil.rmtree(tmp, ignore_errors=True); os.mkdir(tmp)
first = Image.open(fs[0]).convert('RGB'); n = 16
for i, f in enumerate(fs):
    d, k = f'{tmp}/{i:04d}.jpg', i - (len(fs) - n)
    if k < 0: os.symlink(os.path.abspath(f), d)
    else:
        a = (k + 1) / (n + 1); Image.blend(Image.open(f).convert('RGB'), first, a * a * (3 - 2 * a)).save(d, quality=95)
base = ['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', tmp + '/%04d.jpg', '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-an']
target = f'{out}/{name}.mp4'
for crf in range(21, 34):
    subprocess.run(base + ['-crf', str(crf), '-movflags', '+faststart', target], check=True)
    if os.path.getsize(target) <= limit: break
first.save(f'{out}/{name}.webp', quality=85)
print(name, first.size, os.path.getsize(target), round(len(fs) / 30, 2), 's, crf', crf)
shutil.rmtree(tmp)
