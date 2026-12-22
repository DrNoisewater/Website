import asyncio, base64
from playwright.async_api import async_playwright
O='/home/claude/shots/dashboard/'; F='/home/claude/work/fonts/node_modules/@fontsource/'
css=''
for fam,pkg,ws in (('Space Grotesk','space-grotesk',(500,600,700)),('Inter','inter',(400,500,600)),('JetBrains Mono','jetbrains-mono',(500,))):
  for w in ws:
    b=base64.b64encode(open(f'{F}{pkg}/files/{pkg}-latin-{w}-normal.woff2','rb').read()).decode()
    css+=f"@font-face{{font-family:'{fam}';font-weight:{w};src:url(data:font/woff2;base64,{b}) format('woff2')}}"
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for name,w,h,s,m in (('01-desktop-board',1600,1000,1,False),('02-phone-board',390,844,2,True)):
      c=await br.new_context(viewport={'width':w,'height':h},device_scale_factor=s,is_mobile=m,has_touch=m,color_scheme='dark')
      await c.add_init_script("localStorage.setItem('nw-theme',JSON.stringify('dark'));")
      async def font(r): await r.fulfill(status=200,content_type='text/css',body=css)
      async def gh(r): await r.abort()
      await c.route('https://fonts.googleapis.com/**',font); await c.route('https://api.github.com/**',gh)
      pg=await c.new_page(); pg.on('pageerror',lambda e: print(e))
      await pg.goto('http://127.0.0.1:8714/'); await asyncio.sleep(4)
      await pg.screenshot(path=O+name+'.png'); 
      if not m:
        y=await pg.evaluate("(()=>{const e=[...document.querySelectorAll('section.sec h2')].find(x=>x.textContent.includes('Desktop apps'));return e?e.getBoundingClientRect().top+scrollY:0})()")
        await pg.evaluate(f"scrollTo(0,{max(0,y-128)})"); await asyncio.sleep(1.5)
        await pg.screenshot(path=O+'03-desktop-tiles.png')
      else:
        y=await pg.evaluate("(()=>{const e=[...document.querySelectorAll('section.sec h2')].find(x=>x.textContent.includes('Desktop apps'));return e?e.getBoundingClientRect().top+scrollY:0})()")
        await pg.evaluate(f"scrollTo(0,{max(0,y-218)})"); await asyncio.sleep(1.5)
        await pg.screenshot(path=O+'04-phone-tiles.png')
      await c.close()
    await br.close()
asyncio.run(main())
