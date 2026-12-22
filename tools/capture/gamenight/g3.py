import asyncio, json, random, sys, subprocess, time, math
from playwright.async_api import async_playwright
R='/home/claude/work/GameNight2'; PORT=8621; B=f'http://localhost:{PORT}'; O='/home/claude/shots/gamenight3/'
NAMES=['Ada','Max','Juno','Theo']

class T:
  def __init__(s,br): s.br=br; s.ctxs=[]
  async def open(s,names=NAMES):
    s.names=list(names)
    c=await s.br.new_context(viewport={'width':1600,'height':900}); s.ctxs.append(c)
    s.tv=await c.new_page(); s.errs=[]
    s.tv.on('pageerror',lambda e:s.errs.append(str(e)))
    await s.tv.goto(B+'/tv.html?gfx=high'); await s.tv.wait_for_selector('.game-card',timeout=60000)
    ses=await s.tv.evaluate("JSON.parse(localStorage.getItem('gn.tv'))"); s.code=ses['code']
    c2=await s.br.new_context(); s.ctxs.append(c2); s.drv=await c2.new_page(); await s.drv.goto(B+'/api/version')
    await s.drv.evaluate("""async([code,names])=>{window.V={};window.P={};window.S={};let i=0;
      for(const n of names){const r=await(await fetch(`/api/rooms/${code}/join`,{method:'POST',body:JSON.stringify({name:n,kind:'phone',host:i++===0})})).json();P[n]=r.pid;
      S[n]=new EventSource(`/api/rooms/${code}/stream?role=player&pid=${r.pid}`);S[n].onmessage=e=>{const m=JSON.parse(e.data);if(m.type==='state'){V[n]=m.view}}}}""",[s.code,s.names])
    s.pids=await s.drv.evaluate("P"); s.by={v:k for k,v in s.pids.items()}
  async def act(s,n,a,quiet=True,live=False):
    r=await s.drv.evaluate("""async([code,pid,a,ep])=>{const r=await fetch(`/api/rooms/${code}/${ep}`,{method:'POST',body:JSON.stringify(ep==='live'?{pid,data:a,echo:true}:{pid,action:a})});return [r.status,await r.text()]}""",[s.code,s.pids[n],a,'live' if live else 'action'])
    if r[0]!=200 and not quiet: print('ERR',n,a,r[1][:200])
    return r[0]==200
  async def view(s,n='Ada'):
    await asyncio.sleep(0.05); return await s.drv.evaluate("n=>V[n]",n)
  async def start(s,game,options={},seats=None):
    ok=await s.act(s.names[0],{'type':'start','game':game,'seats':[s.pids[n] for n in (seats or s.names)],'options':options},False)
    await asyncio.sleep(1.5); return ok
  async def shot(s,name,wait=3):
    await asyncio.sleep(wait)
    await s.tv.bring_to_front()
    await s.tv.evaluate("document.getElementById('toasts')?.remove()")
    await s.tv.mouse.move(1599,899)
    await s.tv.screenshot(path=O+name+'.png',timeout=90000); print('shot',name,flush=True)
  async def phone_open(s,n):
    c=await s.br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True); s.ctxs.append(c)
    await c.add_init_script(f"localStorage.setItem('gn.pid.{s.code}','{s.pids[n]}');localStorage.setItem('gn.lastRoom','{s.code}')")
    pg=await c.new_page(); pg.on('pageerror',lambda e:s.errs.append('phone '+str(e)))
    await pg.goto(f'{B}/play.html?room={s.code}'); await asyncio.sleep(3); return pg
  async def phone_shot(s,pg,name,wait=1):
    await pg.bring_to_front(); await asyncio.sleep(wait)
    await pg.evaluate("document.getElementById('toasts')?.remove()")
    await pg.screenshot(path=O+name+'.png',timeout=90000); print('shot',name,flush=True)
  async def close(s):
    if s.errs: print('page errors',list(set(s.errs))[:5])
    for c in s.ctxs: await c.close()
    s.ctxs=[]

async def run(games):
  srv=subprocess.Popen(['node','server.js'],cwd=R,env={'PORT':str(PORT),'PUBLIC_URL':'http://gamenight.local','PATH':'/usr/bin:/bin:/usr/local/bin:/opt/node22/bin'},stdout=subprocess.DEVNULL)
  time.sleep(2)
  try:
    async with async_playwright() as p:
      br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
      import g3games as g2games
      for g in games:
        t=T(br); t0=time.time()
        try: await asyncio.wait_for(getattr(g2games,g)(t),280)
        except Exception as e: print('FAIL',g,repr(e)[:400],flush=True)
        await t.close(); print(g,'took',int(time.time()-t0),flush=True)
      await br.close()
  finally: srv.terminate()
asyncio.run(run(sys.argv[1:]))
