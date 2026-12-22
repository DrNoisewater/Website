import asyncio, random, math
N=['Ada','Max','Juno','Theo']

async def lobby(t):
  await t.open(); await t.shot('01-lobby',3)
  h=await t.tv.evaluate("(()=>{const e=document.querySelector('.game-scroll');return e?[e.scrollHeight,e.clientHeight]:null})()"); print('scroll',h)
  for i,cat in enumerate(['Card games','Action & skill']):
    await t.tv.evaluate("c=>{const e=document.querySelector('.game-scroll');const s=[...e.querySelectorAll('.ggroup')].find(x=>x.querySelector('h2').textContent.startsWith(c));e.scrollTop+=s.getBoundingClientRect().top-e.getBoundingClientRect().top}",cat)
    await t.shot(f'0{2+i}-lobby-scrolled-{i+1}',1.5)

async def poker(t):
  await t.open(); await t.start('poker',{'bots':0,'chips':2500})
  async def go(stage,raiser=None):
    for _ in range(40):
      v=await t.view()
      if v['stage']==stage: return
      n=t.by.get(v['current'])
      if not n: await asyncio.sleep(0.5); continue
      lg=(await t.view(n))['legal']
      if raiser==n and lg['canRaise']: await t.act(n,{'type':'raise','to':lg['minRaiseTo']+100,'amount':lg['minRaiseTo']+100}); raiser=None
      else: await t.act(n,{'type':'check' if lg['canCheck'] else 'call'})
  await go('flop','Juno'); await go('turn','Max')
  n=t.by[(await t.view())['current']]; lg=(await t.view(n))['legal']
  await t.act(n,{'type':'raise','to':240,'amount':240})
  await t.shot('10-poker-turn',3)
  n=t.by[(await t.view())['current']]
  pg=await t.phone_open(n); await t.phone_shot(pg,'20-phone-holdem-hand')

async def chess(t):
  await t.open(['Ada','Max']); await t.start('chess',{'side':'first'})
  moves="e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4 b1c3 f6e4 e1g1 b4c3 d4d5 c3f6 f1e1 c6e7 e1e4 d7d6 c1g5 f6g5 f3g5".split()
  sq=lambda s:(8-int(s[1]))*8+'abcdefgh'.index(s[0])
  for i,m in enumerate(moves): await t.act(['Ada','Max'][i%2],{'type':'move','from':sq(m[:2]),'to':sq(m[2:])},False)
  await t.shot('11-chess',3)

async def pool(t):
  await t.open(['Ada','Max']); await t.start('pool',{'break':'first'})
  v=await t.view(); 
  shots=0
  for k in range(14):
    v=await t.view(); n=t.by[v['current']]
    if v.get('finished'): break
    b=v['balls']
    if v.get('ballInHand'):
      if not await t.act(n,{'type':'place','x':-0.6,'y':0.1}): await t.act(n,{'type':'place','x':-0.6,'y':-0.25})
      v=await t.view(); b=v['balls']
    c=b[0]
    if k==0: ang=math.atan2(-c[1],0.62-c[0]); power=0.95
    else:
      tg=random.choice([x for i,x in enumerate(b) if i and x and i!=8]); ang=math.atan2(tg[1]-c[1],tg[0]-c[0])+random.uniform(-.03,.03); power=0.55
    ok=False
    for _ in range(40):
      if await t.act(n,{'type':'shoot','angle':ang,'power':power}): ok=True; break
      await asyncio.sleep(0.5)
    shots+=ok
    if shots>=5: break
  await asyncio.sleep(14)
  v=await t.view(); n=t.by[v['current']]
  print('pool onTable',sum(1 for x in v['balls'] if x),v.get('ballInHand'))
  if v.get('ballInHand'):
    await t.act(n,{'type':'place','x':-0.6,'y':0.1}); v=await t.view()
  pg=await t.phone_open(n)
  c=v['balls'][0]; tg=min([x for i,x in enumerate(v['balls']) if i and x and i!=8],key=lambda x:(x[0]-c[0])**2+(x[1]-c[1])**2)
  ang=math.atan2(tg[1]-c[1],tg[0]-c[0])
  a={'type':'aim','angle':ang,'power':0.6,'pull':True,'sx':0,'sy':0}
  await t.act(n,a); await t.act(n,{'k':'aim','by':t.pids[n],'a':ang,'p':0.6,'sx':0,'sy':0},live=True)
  await t.shot('12-pool',4)
  await t.phone_shot(pg,'21-phone-pool-aim',3)

async def darts(t):
  await t.open(); await t.start('darts',{'mode':'501'})
  targets=[(0,-103),(0,-100),(-30,-95),(5,-103),(20,60),(0,0),(-6,-105),(0,-102),(40,40),(2,-103),(0,-2)]
  for k,(x,y) in enumerate(targets):
    for _ in range(30):
      v=await t.view(); n=t.by[v['current']]
      if await t.act(n,{'type':'throw','x':x,'y':y,'vx':0,'vy':-4}): break
      await asyncio.sleep(0.5)
    await asyncio.sleep(1.2)
  await t.shot('13-darts',4)
  v=await t.view(); pg=await t.phone_open(t.by[v['current']]); await t.phone_shot(pg,'23-phone-darts',3)

async def landlord(t):
  await t.open(); await t.start('landlord',{'bots':0,'rounds':20})
  for k in range(240):
    v=await t.view()
    if v.get('round',0)>=8 and v.get('phase') in ('roll','buy'): break
    n=t.by.get(v.get('current'))
    ph=v.get('phase')
    if ph=='auction':
      for m in N: await t.act(m,{'type':'pass'})
    elif n:
      order={'buy':['buy','auction'],'debt':['pay','bankrupt']}.get(ph,['roll','end','ok','next'])
      for a in order:
        if await t.act(n,{'type':a}): break
    await asyncio.sleep(max(0.2,min((v.get('hold') or 0)/1000,2.5)))
  print('landlord round',v.get('round'),v.get('phase'))
  await t.shot('14-landlords',6)
  v=await t.view(); pg=await t.phone_open(t.by[v['current']]); await t.phone_shot(pg,'24-phone-landlords',2)

async def conquest(t):
  await t.open(); await t.start('conquest',{'bots':0,'limit':20})
  adj=None; turns=0
  for k in range(400):
    v=await t.view()
    if turns>=9 or v.get('finished'): break
    n=t.by.get(v.get('current'))
    if not n: await asyncio.sleep(0.5); continue
    pv=await t.view(n); me=t.pids[n]; own=[i for i,o in enumerate(pv['owner']) if o==me]; ph=pv['phase']
    if ph=='reinforce' or (ph=='attack' and pv.get('reserve',0)>0):
      if len(pv.get('hand',[]))>=5:
        ids=[c['id'] for c in pv['hand']]
        import itertools
        for c in itertools.combinations(ids,3):
          if await t.act(n,{'type':'trade','cards':list(c)}): break
        continue
      random.shuffle(own)
      for i in own:
        if await t.act(n,{'type':'place','t':i,'n':pv['reserve']}): break
      await t.act(n,{'type':'endreinforce'})
    elif ph=='attack':
      done=0
      cand=sorted(own,key=lambda i:-pv['armies'][i])[:6]
      for f in cand:
        if pv['armies'][f]<3: continue
        for to in random.sample(range(len(pv['owner'])),len(pv['owner'])):
          if pv['owner'][to]!=me and await t.act(n,{'type':'attack','from':f,'to':to,'blitz':True}):
            done=1; break
        if done: break
      w=await t.view(n)
      if w['phase']=='occupy':
        p=w.get('pend') 
        for a in range(40,0,-1):
          if await t.act(n,{'type':'occupy','n':a}): break
      elif w['phase']=='attack' and (not done or random.random()<0.5):
        if await t.act(n,{'type':'endturn'}): turns+=1
    elif ph=='occupy':
      for a in range(40,0,-1):
        if await t.act(n,{'type':'occupy','n':a}): break
    elif ph=='fortify':
      if await t.act(n,{'type':'endturn'}): turns+=1
    await asyncio.sleep(0.3)
  print('conquest turns',turns)
  await t.shot('15-conquest',6)

async def mahjong(t):
  await t.open(); await t.start('mahjong',{'hands':4,'minFaan':3})
  d=0
  for k in range(300):
    v=await t.view()
    if d>=30: break
    moved=False
    for n in N:
      pv=await t.view(n)
      if pv['phase']=='claim': await t.act(n,{'type':'pass'}); moved=True
      elif pv['phase']=='discard' and pv.get('drawn') is not None:
        h=pv['hand']
        k_=max(h,key=lambda x:(h.count(x)==1)*10+random.random()*5)
        if await t.act(n,{'type':'discard','tile':k_}): d+=1; moved=True
      elif pv['phase']=='discard' and pv.get('hint',{}).get('discards') is not None:
        if await t.act(n,{'type':'discard','tile':random.choice(pv['hand'])}): d+=1; moved=True
    await asyncio.sleep(0.4)
  print('discards',d)
  await t.shot('16-mahjong',3)
  pg=await t.phone_open('Ada'); await t.phone_shot(pg,'25-phone-mahjong',2)

async def tumble(t):
  await t.open(); await t.start('stacktower',{'layers':16})
  pulls=0
  for k in range(80):
    v=await t.view()
    if pulls>=8 or v.get('finished'): break
    n=t.by[v['current']]
    if v['phase']=='pick':
      L=random.randrange(1,13); s=1
      if await t.act(n,{'type':'select','layer':L,'slot':random.choice([0,2,1])}):
        sel=(await t.view())['sel']
        await asyncio.sleep(2.0)
        if await t.act(n,{'type':'pull','layer':sel['layer'],'slot':sel['slot'],'ms':2500,'jitter':0}): pulls+=1
    else:
      for s in (1,0,2):
        if await t.act(n,{'type':'place','slot':s}): break
    await asyncio.sleep(1.2)
  await asyncio.sleep(3)
  v=await t.view(); n=t.by[v['current']]
  for L in (6,7,5,8,4,9):
    if await t.act(n,{'type':'select','layer':L,'slot':2}) or await t.act(n,{'type':'select','layer':L,'slot':0}): break
  print('pulls',pulls,v.get('finished'))
  await t.shot('17-tumble-tower',5)
  pg=await t.phone_open(n); await t.phone_shot(pg,'26-phone-tumble',3)

async def doodle(t):
  await t.open(); await t.start('doodle',{'time':'120'})
  v=await t.view(); n=t.by[v['drawer']]
  await t.act(n,{'type':'pick','index':0},False)
  pv=await t.view(n); print('word',pv.get('word'),'drawer',n)
  strokes=[]
  def st(c,w,pts): strokes.append({'id':len(strokes)+1,'c':c,'w':w,'p':[int(a) for p in pts for a in p]})
  def circ(cx,cy,rx,ry,a0=0,a1=2*math.pi,m=40): return [(cx+rx*math.cos(a0+(a1-a0)*i/m),cy+ry*math.sin(a0+(a1-a0)*i/m)) for i in range(m+1)]
  def line(*p):
    out=[]
    for (a,b),(c,d) in zip(p,p[1:]): out+=[(a+(c-a)*i/10,b+(d-b)*i/10) for i in range(11)]
    return out
  # palette index is applied by the app
  st(1,1,line((60,630),(300,610),(620,640),(940,615)))
  st(0,1,line((300,620),(300,380),(620,380),(620,625)))
  st(2,1,line((270,395),(460,220),(650,395),(270,395)))
  st(0,1,line((420,620),(420,500),(500,500),(500,625)))
  for x in (325,530): st(3,1,line((x,420),(x+65,420),(x+65,480),(x,480),(x,420))); st(3,0,line((x+32,420),(x+32,480))); st(3,0,line((x,450),(x+65,450)))
  st(2,1,line((540,300),(540,235),(585,235),(585,340)))
  for i in range(3): st(5,0,circ(575+i*35,200-i*40,20+i*7,16+i*5))
  st(4,1,circ(820,160,70,70))
  for i in range(8):
    a=i*math.pi/4; st(4,1,line((820+95*math.cos(a),160+95*math.sin(a)),(820+135*math.cos(a),160+135*math.sin(a))))
  st(0,1,line((770,625),(770,500))); st(1,1,circ(770,450,85,75)); st(1,1,circ(735,480,55,50)); st(1,1,circ(815,485,55,50))
  for x in range(90,260,40): st(2,0,line((x,625),(x,575))); st(4,1,circ(x,562,13,13,m=14))
  for s in strokes: await t.act(n,{'type':'draw','segs':[s]},False)
  others=[m for m in N if m!=n]
  for m,g in zip(others,['castle','farm','village']): await t.act(m,{'type':'guess','text':g})
  await t.shot('18-doodle-dash',3)
  pg=await t.phone_open(n); await t.phone_shot(pg,'22-phone-doodle-draw',3)

async def munchers(t):
  await t.open(); await t.start('hippos',{'marbles':32})
  await asyncio.sleep(5)
  for i in range(10):
    for m in N: await t.act(m,{'type':'chomp'})
    await asyncio.sleep(0.7)
  await t.shot('19-marble-munchers',0)

async def cheese(t):
  await t.open(); await t.start('mousetrap',{})
  best=0
  for k in range(150):
    v=await t.view()
    if len(v['parts'])>=len(v['partNames'])-1 or v.get('finished'): break
    n=t.by[v['current']]
    await t.act(n,{'type':'roll' if v['phase']=='roll' else 'pass'})
    await asyncio.sleep(0.6)
  print('parts',len(v['parts']),len(v['partNames']))
  await t.shot('19-cheese-chase',7)
