import asyncio, subprocess, json, os, shutil, time, urllib.request
from playwright.async_api import async_playwright
BIN='/home/claude/work/courier'; D='/tmp/cr/'; O='/home/claude/shots/courier/'
shutil.rmtree(D,ignore_errors=True); os.makedirs(D+'files')
procs=[subprocess.Popen([BIN,'relay','-data',D+'relay','-listen','127.0.0.1:47800','-public','127.0.0.1:47800'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)]
time.sleep(1.5)
code=open(D+'relay/relay-code.txt').read().strip()
P={'Juno':47701,'Ada':47702,'Max':47703}
for i,(n,port) in enumerate(P.items()):
  os.makedirs(D+n)
  json.dump({'name':n,'port':47710+i,'advertise':'127.0.0.1:%d'%(47710+i),'receiveDir':D+n+'/Received'},open(D+n+'/config.json','w'))
  procs.append(subprocess.Popen([BIN,'-data',D+n,'-ui-port',str(port),'-no-browser'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL))
time.sleep(2)
def mk(name,mb):
  p=D+'files/'+name
  with open(p,'wb') as f: f.truncate(mb*1024*1024)
  return p
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg={}
    for n,port in P.items():
      c=await br.new_context(viewport={'width':1440,'height':1000},color_scheme='dark')
      await c.grant_permissions(['notifications'],origin=f'http://127.0.0.1:{port}')
      pg[n]=await c.new_page(); pg[n].on('dialog',lambda d: print(d.message))
      await pg[n].goto(f'http://127.0.0.1:{port}/?t='+open(D+n+'/ui.token').read().strip())
    async def api(n,m,path,body=None):
      return await pg[n].evaluate("""async([m,p,b])=>{const r=await fetch(p,{method:m,headers:{'X-Courier':'1','Content-Type':'application/json'},body:b?JSON.stringify(b):undefined});return r.json()}""",[m,path,body])
    async def state(n): return await api(n,'GET','/api/state')
    for n in P: print(await api(n,'POST','/api/relay',{'code':code}))
    await asyncio.sleep(2)
    for n in ('Ada','Max'):
      inv=(await state('Juno'))['me']['invite']
      print(await api(n,'POST','/api/friends',{'invite':inv})); await asyncio.sleep(3)
    s=await state('Juno'); K={f['name']:f['key'] for f in s['friends']}
    JK=(await state('Ada'))['friends'][0]['key']
    print([(f['name'],f.get('online'),f['pending']) for f in s['friends']])
    # shared folder with Ada
    for n,who,k in (('Juno','Ada',K['Ada']),('Ada','Juno',JK)):
      d='/tmp/'+n+'/Studio Shared'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
      if n=='Juno':
        for fn in ('mix-notes.md','cover-art.png','setlist.txt','poster.svg','budget.csv'): open(d+'/'+fn,'w').write('sample '+fn)
      print(await api(n,'POST','/api/share',{'key':k,'path':d}))
    async def send(n,label,paths):
      card=pg[n].locator('#friends .fname',has_text=label).locator('xpath=ancestor::div[contains(@class,"friend")][last()]')
      await card.locator('.fileInput').set_input_files(paths)
    await asyncio.sleep(5)
    await send('Juno','Max',[mk('game-night-rules.pdf',3),mk('logo-final.png',1)])
    await api('Ada','POST','/api/text',{'key':JK,'text':'Got the new mix, it sounds great!'})
    MJ=(await state('Max'))['friends'][0]['key']
    await api('Juno','POST','/api/text',{'key':K['Max'],'text':'Sending the trip video now. Grab a coffee ☕'})
    await api('Max','POST','/api/text',{'key':MJ,'text':'Perfect, keeping Courier open.'})
    await send('Ada','Juno',[mk('beach-photos.zip',12)])
    await asyncio.sleep(8)
    cdp=await pg['Juno'].context.new_cdp_session(pg['Juno'])
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':5,'downloadThroughput':-1,'uploadThroughput':9*1024*1024})
    await send('Juno','Ada',[mk('road-trip-4k.mp4',480)])
    await asyncio.sleep(28)
    await pg['Juno'].mouse.move(2,2)
    await pg['Juno'].screenshot(path=O+'01-main-transfer.png')
    await pg['Juno'].screenshot(path=O+'02-full-page.png',full_page=True)
    await br.close()
asyncio.run(main())
for x in procs: x.terminate()
