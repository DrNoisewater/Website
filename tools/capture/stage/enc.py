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
base=['ffmpeg','-v','error','-y','-framerate','24','-i',tmp+'/%04d.jpg','-c:v','libx264','-preset','slow','-pix_fmt','yuv420p','-an']
crf=22; out_f=f'{out}/{name}.mp4'
subprocess.run(base+['-crf','22','-movflags','+faststart',out_f],check=True); s=os.path.getsize(out_f)
br=int(lim*8*.95/(len(fs)/24))
while s>lim:
    crf=f'2pass {br}'
    subprocess.run(base+['-b:v',str(br),'-pass','1','-passlogfile',src+'_2p','-f','null','-'],check=True)
    subprocess.run(base+['-b:v',str(br),'-pass','2','-passlogfile',src+'_2p','-movflags','+faststart',out_f],check=True)
    s=os.path.getsize(out_f); br=int(br*.93)
first.save(f'{out}/{name}.webp',quality=85)
print(name,first.size,s,len(fs)/24,'crf',crf)
shutil.rmtree(tmp)
