import sys,glob,os,subprocess,shutil
from PIL import Image
# enc.py FRAMES_DIR NAME MAX_BYTES : loop cross-fade, crf 22 (raised only if over the size limit), poster q85
src,name,lim=sys.argv[1],sys.argv[2],int(sys.argv[3]); out='/home/user/Website/src/img/stage'
fs=sorted(glob.glob(src+'/*.jpg')); tmp=src+'_x'; shutil.rmtree(tmp,ignore_errors=True); os.mkdir(tmp)
first=Image.open(fs[0]).convert('RGB'); n=14
for i,f in enumerate(fs):
    d=f'{tmp}/{i:04d}.jpg'; k=i-(len(fs)-n)
    if k<0: os.symlink(os.path.abspath(f),d)
    else:
        a=(k+1)/(n+1); Image.blend(Image.open(f).convert('RGB'),first,a*a*(3-2*a)).save(d,quality=95)
for crf in (22,24,26,28,30,32):
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','24','-i',tmp+'/%04d.jpg','-c:v','libx264','-preset','slow','-crf',str(crf),'-pix_fmt','yuv420p','-an','-movflags','+faststart',f'{out}/{name}.mp4'],check=True)
    s=os.path.getsize(f'{out}/{name}.mp4')
    if s<=lim: break
first.save(f'{out}/{name}.webp',quality=85)
print(name,first.size,s,len(fs)/24,'crf',crf)
shutil.rmtree(tmp)
