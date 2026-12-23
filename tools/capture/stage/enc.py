import sys,glob,os,subprocess,shutil
from PIL import Image
# enc.py FRAMES_DIR NAME MAX_BYTES
src,name,lim=sys.argv[1],sys.argv[2],int(sys.argv[3]); out='/home/user/Website/src/img/stage'
fs=sorted(glob.glob(src+'/*.jpg')); tmp=src+'_x'; shutil.rmtree(tmp,ignore_errors=True); os.mkdir(tmp)
first=Image.open(fs[0]).convert('RGB'); n=14
for i,f in enumerate(fs):
    d=f'{tmp}/{i:04d}.png'; k=i-(len(fs)-n)
    im=Image.open(f).convert('RGB')
    if k>=0: a=(k+1)/(n+1); a=a*a*(3-2*a); im=Image.blend(im,first,a)
    im.save(d,compress_level=1)
dur=len(fs)/24; br=int(lim*8*.94/dur)
base=['ffmpeg','-v','error','-y','-framerate','24','-i',tmp+'/%04d.png','-c:v','libx264','-preset','slow','-pix_fmt','yuv420p','-an']
while True:
    log=src+'_2pass'
    subprocess.run(base+['-b:v',str(br),'-pass','1','-passlogfile',log,'-f','null','-'],check=True)
    subprocess.run(base+['-b:v',str(br),'-pass','2','-passlogfile',log,'-movflags','+faststart',f'{out}/{name}.mp4'],check=True)
    s=os.path.getsize(f'{out}/{name}.mp4')
    if s<=lim: break
    br=int(br*.9)
first.save(f'{out}/{name}.webp',quality=80)
print(name,s,dur,br)
shutil.rmtree(tmp)
