import os, sys, time, random, shutil
sys.path.insert(0,'/home/claude/work/Atlas')
os.environ['ATLAS_NO_UPDATE_CHECK']='1'
from atlas import health
from atlas.server import App, serve
from atlas import scanner
random.seed(7)
R='/tmp/Drives'; shutil.rmtree(R,ignore_errors=True)
TB=1024**4; GB=1024**3
CAP={'Desktop':(1*TB,612*GB),'Laptop':(512*GB,301*GB),'Backup HDD':(6*TB,int(2.1*TB)),'Home Server':(8*TB,int(3.4*TB))}
def usage(p):
    for k,(t,u) in CAP.items():
        if p.startswith(R+'/'+k): return {'total':t,'used':u,'free':t-u,'online':True,'pct':round(100*u/t,1)}
health.usage=usage
def mk(drive,rel,kb,age=None,copies=()):
    p=f'{R}/{drive}/{rel}'; os.makedirs(os.path.dirname(p),exist_ok=True)
    with open(p,'wb') as f: f.write(rel.encode()+os.urandom(64)); f.truncate(int(kb*1024))
    d=age if age is not None else random.randint(5,900); t=time.time()-d*86400; os.utime(p,(t,t))
    for c in copies:
        q=f'{R}/{c}/{rel}'; os.makedirs(os.path.dirname(q),exist_ok=True); shutil.copy2(p,q)
B=('Backup HDD',)
for i in range(1,181): mk('Desktop',f'Pictures/Summer Trip 2024/IMG_{2000+i}.jpg',random.randint(1500,5000),500,B)
for i in range(1,121): mk('Desktop',f'Pictures/Birthday 2025/IMG_{4000+i}.jpg',random.randint(1500,5000),300,('Home Server',))
for i in range(1,71): mk('Desktop',f'Pictures/Vacation 2026/DSC_{700+i}.jpg',random.randint(3000,8000),60)
for i in range(1,9): mk('Laptop',f'Videos/Camera/clip_{i:02d}.mp4',random.randint(60000,160000),45)
for n in ['Resume 2026.pdf','Lease agreement.pdf','Tax return 2025.pdf','Car insurance.pdf','Recipes.docx','Budget 2026.xlsx']: mk('Desktop','Documents/'+n,random.randint(80,900),None,B)
for n in ['Cover letter.docx','House plan notes.md','Warranty scans.pdf']: mk('Desktop','Documents/'+n,random.randint(40,700))
for proj,files,cp in [('stagehand',['package.json','README.md','src/main.ts','src/library.ts','src/player.ts','assets/stagehand-logo.png','assets/stagehand-logo-dark.png','docs/design.md'],B),
    ('game-night',['package.json','server.js','games/yacht.js','games/chess.js','games/poker.js','public/tv.html','assets/game-night-logo.svg'],('Backup HDD','Home Server')),
    ('magnitude',['package.json','src/main.js','src/scale.js','assets/magnitude-logo.png','README.md'],())]:
    for f in files: mk('Desktop',f'Projects/{proj}/{f}',random.randint(4,400),random.randint(2,60),cp)
for i in range(1,13): mk('Desktop',f'Projects/blender-house/textures/wall_{i:02d}.png',random.randint(2000,9000),90,B)
mk('Desktop','Projects/blender-house/house.blend',84000,20)
for i in range(1,31): mk('Home Server',f'Music/Album/track_{i:02d}.flac',random.randint(20000,34000),700,B)
for n in ['ubuntu-server.iso','driver-setup.exe','old-installer.msi','fonts.zip']: mk('Desktop','Downloads/'+n,random.randint(9000,200000),120)
for i in range(1,9): mk('Desktop',f'Projects/game-night/node_modules/dep{i}/index.js',random.randint(9000,30000),20)
for i in range(1,5): mk('Desktop',f'Projects/stagehand/node_modules/lib{i}/bundle.js',random.randint(20000,60000),30)
for i in range(2001,2041):
    shutil.copy2(f'{R}/Desktop/Pictures/Summer Trip 2024/IMG_{i}.jpg', (os.makedirs(f'{R}/Desktop/Pictures/Phone dump',exist_ok=True) or f'{R}/Desktop/Pictures/Phone dump/IMG_{i}.jpg'))
home='/tmp/atlas-home'; shutil.rmtree(home,ignore_errors=True)
app=App(home)
for name,role in [('Desktop','primary'),('Laptop','primary'),('Backup HDD','backup'),('Home Server','backup')]:
    app.cfg.add_location(name,f'{R}/{name}',role,name)
app.cfg.save(app.cfg_path)
print(scanner.full_scan(app.db,app.cfg,lambda *a:None))
httpd=serve(app,8713); print('ready',flush=True)
while True: time.sleep(60)
