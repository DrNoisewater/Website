import asyncio
from playwright.async_api import async_playwright
O='/home/claude/shots/headsup/'; B='http://localhost:8712'
import sys; sys.path.insert(0,'/home/claude/work/Headsup')
from headsup.auth import COOKIE
async def main():
  tok=open('/home/claude/work/hs/session').read()
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    async def ctx(w,h,s,m):
      c=await br.new_context(viewport={'width':w,'height':h},device_scale_factor=s,is_mobile=m,has_touch=m,color_scheme='dark',timezone_id='America/New_York')
      await c.add_cookies([{'name':COOKIE,'value':tok,'url':B}]); return c
    c=await ctx(1600,1040,1,False); pg=await c.new_page(); await pg.goto(B+'/'); await asyncio.sleep(2)
    await pg.screenshot(path=O+'01-desktop-status.png')
    await pg.locator('#tabs button[data-tab="notify"]').click(); await asyncio.sleep(2)
    await pg.screenshot(path=O+'02-desktop-notifications.png')
    await pg.locator('#tabs button[data-tab="people"]').click(); await asyncio.sleep(1)
    await pg.get_by_text('Office Mon–Fri arrive').click(); await asyncio.sleep(1.5)
    await pg.screenshot(path=O+'05-desktop-people-week.png'); await c.close()
    c=await ctx(390,844,2,True); pg=await c.new_page(); await pg.goto(B+'/'); await asyncio.sleep(2)
    await pg.screenshot(path=O+'04-phone-status.png')
    await pg.locator('#tabs button[data-tab="notify"]').click(); await asyncio.sleep(2)
    await pg.evaluate("window.scrollTo(0, document.querySelector('.phone').getBoundingClientRect().top+window.scrollY-16)"); await asyncio.sleep(1)
    await pg.screenshot(path=O+'03-phone-notifications.png'); await c.close()
    await br.close()
asyncio.run(main())
