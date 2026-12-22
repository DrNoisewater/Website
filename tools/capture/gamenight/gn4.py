import asyncio, json, random
from playwright.async_api import async_playwright
B='http://localhost:8611'; O='/home/claude/shots/gamenight/'
NAMES=['Ada','Max','Juno','Theo']

async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    tvc=await br.new_context(viewport={'width':1600,'height':900})
    tv=await tvc.new_page()
    await tv.goto(B+'/tv.html'); await tv.wait_for_selector('.game-card')
    s=await tv.evaluate("JSON.parse(localStorage.getItem('gn.tv'))")
    code=s['code']
    drv=await br.new_page(); await drv.goto(B+'/api/version')
    await drv.evaluate("""async ([code,names])=>{window.V={};window.P={};window.S={};
      for(const n of names){const r=await (await fetch(`/api/rooms/${code}/join`,{method:'POST',body:JSON.stringify({name:n,kind:'phone'})})).json();P[n]=r.pid;
      S[n]=new EventSource(`/api/rooms/${code}/stream?role=player&pid=${r.pid}`);S[n].onmessage=e=>{const m=JSON.parse(e.data);if(m.type==='state'){V[n]=m.view}}}}""",[code,NAMES])
    pids=await drv.evaluate("P"); byid={v:k for k,v in pids.items()}
    async def act(n,a,ok=False):
      r=await drv.evaluate("""async([code,pid,a])=>{const r=await fetch(`/api/rooms/${code}/action`,{method:'POST',body:JSON.stringify({pid,action:a})});return [r.status,await r.json()]}""",[code,pids[n],a])
      await asyncio.sleep(0.04)
      if r[0]!=200 and not ok: print('ERR',n,a,r[1])
      return r[0]==200
    async def view(n='Ada'): return await drv.evaluate("n=>V[n]",n)
    async def shot(name,wait=4):
      await asyncio.sleep(wait)
      await tv.evaluate("document.getElementById('toasts')?.remove()")
      await tv.mouse.move(1599,899)
      await tv.screenshot(path=O+name+'.png'); print('shot',name)
    async def lobby(): await act('Ada',{'type':'lobby'},True); await asyncio.sleep(0.3)
    async def phone(n,name):
      c=await br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
      await c.add_init_script(f"localStorage.setItem('gn.pid.{code}','{pids[n]}');localStorage.setItem('gn.lastRoom','{code}')")
      pg=await c.new_page(); await pg.goto(f'{B}/play.html?room={code}'); await asyncio.sleep(3)
      await pg.evaluate("document.getElementById('toasts')?.remove()")
      await pg.screenshot(path=O+name+'.png'); print('shot',name); await c.close()

    # Chinese checkers
    await act('Ada',{'type':'start','game':'chinesecheckers','seats':[pids[n] for n in NAMES],'options':{'size':4}})
    corners=[(4,-8),(8,-4),(4,4),(-4,8),(-8,4),(-4,-4)]
    def dist(h,a): q,r=a; return max(abs(h['q']-q),abs(h['r']-r),abs(h['q']+h['r']-q-r))
    done=0
    for k in range(400):
      v=await view()
      if done>=40: break
      n=byid.get(v['current'])
      if not n: await asyncio.sleep(0.4); continue
      pv=await view(n)
      if 'moves' not in pv: await asyncio.sleep(0.1); continue
      a=corners[v['target'][pids[n]]]; H=v['holes']
      opts=[(dist(H[int(f)],a)-dist(H[t],a)+0.15*dist(H[int(f)],a)+random.random(),int(f),t) for f,ts in pv['moves'].items() for t in ts]
      _,f,t=max(opts); await act(n,{'type':'move','from':f,'to':t}); done+=1
    await shot('05-chinese-checkers',0.6)
    await lobby()

    for attempt in range(8):
      await lobby(); await act('Ada',{'type':'start','game':'wildcards','seats':[pids[n] for n in NAMES],'options':{'bots':0}})
      plays=0; found=False
      for k in range(60):
        v=await view(); n=byid.get(v['current'])
        if not n or v['finished']: break
        pv=await view(n)
        h=pv['hand']
        if plays>=9 and 5<=len(h)<=8 and len(pv['playable'])>=2 and not pv['mustColor'] and not pv['drawnId'] and v['top']['c']!='w' and len({c['c'] for c in h})>=3 and max(v['counts'].values())<=9: found=True; break
        if pv['mustColor']: await act(n,{'type':'color','color':max('rygb',key=lambda x:sum(c['c']==x for c in h))})
        elif pv['playable']:
          c=next(c for c in h if c['id']==pv['playable'][0]); await act(n,{'type':'play','id':c['id'],'color':'g'},True); plays+=1
        elif pv.get('drawnId'): await act(n,{'type':'keep'},True)
        else: await act(n,{'type':'draw'},True)
        await asyncio.sleep(0.05)
      if found: break
    print('found',found)
    await shot('08-wildcards-table')
    await phone(byid[(await view())['current']],'06-phone-wildcards-hand')
    await br.close()
asyncio.run(main())
