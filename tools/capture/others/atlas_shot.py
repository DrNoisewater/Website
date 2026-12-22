import asyncio
from playwright.async_api import async_playwright
O='/home/claude/shots/atlas/'; B='http://127.0.0.1:8713/'
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=await br.new_context(viewport={'width':1304,'height':960},color_scheme='dark')
    pg=await c.new_page(); pg.on('pageerror',lambda e: print(e))
    async def shot(n,full=False):
      await asyncio.sleep(2.5); await pg.evaluate("document.querySelector('#toast').className='';document.querySelector('#toast').textContent=''")
      await pg.screenshot(path=O+n+'.png',full_page=full); print(n)
    await pg.goto(B); await shot('01-overview')
    await pg.goto(B+'#coverage'); await shot('03-backups-at-risk')
    await pg.goto(B+'#cleanup'); await shot('04-cleanup')
    await pg.goto(B+'#overview'); await pg.fill('#q','find my stage hand logo'); await shot('02-search')
    await br.close()
asyncio.run(main())
