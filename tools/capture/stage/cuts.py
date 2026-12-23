#!/usr/bin/env python3
"""Part A: cut the stage loops out of the films already in src/img/.
Run from anywhere: python3 tools/capture/stage/cuts.py [name ...]"""
import os, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
IMG, OUT = ROOT + '/src/img', ROOT + '/src/img/stage'
TMP = tempfile.mkdtemp()
FADE = 0.6

def ff(*a):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-threads', '2', *a], check=True)

def encode(src, start, length, chain, name, limit):
    """chain turns [0:v] into one [v]-ready stream; the last 0.6 s fades into frame one."""
    graph = (f'[0:v]fps=24,{chain},setsar=1,format=yuv420p,split[a][b];'
             f'[a]trim=start={FADE},setpts=PTS-STARTPTS,fps=24[m];'
             f'[b]trim=0:{FADE},setpts=PTS-STARTPTS,fps=24[h];'
             f'[m][h]xfade=duration={FADE}:offset={length - FADE:.3f},format=yuv420p[v]')
    out = f'{OUT}/{name}.mp4'
    for crf in (23, 26, 28, 30, 32, 34):
        ff('-ss', str(start), '-t', str(length + FADE), '-i', src, '-filter_complex', graph,
           '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf),
           '-movflags', '+faststart', out)
        if os.path.getsize(out) <= limit:
            break
    ff('-i', out, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '80', f'{OUT}/{name}.webp')
    print(name, crf, os.path.getsize(out))

def plain_foot(w, top, h, rgb):
    """Pad a w x top picture down to w x h with one colour, faded in over its last 50 rows."""
    from PIL import Image
    g = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y in range(top - 50, h):
        g.paste(rgb + (int(255 * min(1, (y - top + 50) / 50)),), (0, y, w, y + 1))
    path = f'{TMP}/foot-{w}x{h}.png'
    g.save(path)
    hexa = '0x%02x%02x%02x' % rgb
    return (f'pad={w}:{h}:0:0:color={hexa}[q];movie={path},loop=-1:1,setpts=N/24/TB[f];'
            f'[q][f]overlay=shortest=1')

BIG, SMALL = 1_800_000, 700_000
want = sys.argv[1:]
def on(n): return not want or n in want
os.makedirs(OUT, exist_ok=True)

if on('stagehand'):
    s = f'{IMG}/song-guitar.mp4'
    # below the button bar and lyrics; the foot is extended so the neck sits higher
    foot = 'split[x][y];[y]crop=iw:100:0:ih-100,vflip,boxblur=12:2,eq=brightness=-0.12[p];[x][p]vstack'
    encode(s, 4.0, 8.4, f'crop=1120:600:40:150,{foot},scale=1280:800:flags=lanczos', 'stagehand', BIG)
    encode(s, 4.0, 8.4, f'crop=560:600:300:150,{foot},scale=640:800:flags=lanczos', 'stagehand-s', SMALL)

if on('piano'):
    # keys and falling notes, with plain dark below for the name to cover
    encode(f'{IMG}/piano-vr.mp4', 17.0, 8.4, f'crop=560:620:240:130,{plain_foot(560, 620, 900, (20, 13, 9))}', 'piano', BIG)

if on('pizzasim'):
    s = f'{IMG}/pizza-shop.mp4'
    L = 8.0 - FADE
    # follow the counter as the camera drifts
    encode(s, 0, L, "crop=896:560:'max(120,250-t*17)':100,scale=1280:800:flags=lanczos", 'pizzasim', BIG)
    encode(s, 0, L, "crop=496:620:'max(290,460-t*22)':80,scale=640:800:flags=lanczos", 'pizzasim-s', SMALL)

if on('rubeworks'):
    s = f'{IMG}/rube-title.mp4'
    navy = (14, 26, 78)
    encode(s, 1.8, 9.0, f'crop=1280:690:0:30,{plain_foot(1280, 690, 800, navy)}', 'rubeworks', BIG)
    encode(s, 1.8, 9.0, f'crop=720:720:296:0,scale=640:640:flags=lanczos,{plain_foot(640, 640, 800, navy)}', 'rubeworks-s', SMALL)
