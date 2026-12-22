import asyncio
from playwright.async_api import async_playwright
O='/home/claude/shots/tvdashboard2/'; B='http://127.0.0.1:18896'
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=await br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,color_scheme='dark')
    pg=await c.new_page(); await pg.goto(B+'/'); await asyncio.sleep(1.5)
    await pg.evaluate("""async()=>{const j=(u,b,m='POST')=>fetch(u,{method:m,headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
      await j('/api/rooms/living/pair',{});await j('/api/rooms/bedroom/pair',{});await new Promise(r=>setTimeout(r,800));
      await j('/api/rooms/living/refresh',{});await j('/api/rooms/bedroom/refresh',{});
      
      await j('/api/rooms/bedroom',{favorites:['111299001912','3201907018807','a3','a4','a5','a6','a7','a8','a10']},'PATCH')}""")
    async def shot(name):
      await asyncio.sleep(2); await pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
      await pg.screenshot(path=O+name+'.png'); print(name)
    await pg.reload(); await asyncio.sleep(1)
    await shot('01-remote')
    await pg.get_by_role('button',name='Apps',exact=True).first.click(); await asyncio.sleep(1)
    await pg.evaluate("()=>{const x=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&/pin to the TV/.test(e.textContent)); document.body.style.paddingBottom='500px'; const r=x.getBoundingClientRect(); scrollTo(0,r.bottom+scrollY-84)}"); await shot('02-apps')
    await pg.get_by_role('button',name='Customize',exact=True).first.click(); await asyncio.sleep(1.5); await pg.evaluate("()=>{const x=[...document.querySelectorAll('*')].find(e=>/^Tiles \\(/i.test(e.textContent.trim())&&e.children.length===0); scrollTo(0,x.getBoundingClientRect().top+scrollY-140)}"); await shot('02-customize')
    await pg.screenshot(path=O+'02-customize-full.png',full_page=True)
    t=await br.new_page(viewport={'width':1600,'height':900})
    await t.goto(B+'/tv/bedroom'); await asyncio.sleep(2); await t.screenshot(path=O+'04-tv-home.png')
    await br.close()
asyncio.run(main())
