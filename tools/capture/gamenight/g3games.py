import asyncio,json,random,itertools
from collections import Counter
N=['Ada','Max','Juno','Theo']

async def airhockey(t):
  await t.open(['Ada','Max']); await t.start('airhockey',{'to':10},['Ada','Max'])
  await asyncio.sleep(3)
  async def play(secs):
    loop=asyncio.get_event_loop(); end=loop.time()+secs
    while loop.time()<end:
      for n in ['Ada','Max']:
        await t.act(n,{'k':'m','u':round(random.uniform(.15,.85),3),'w':round(random.uniform(.1,.9),3)},True,True)
      await asyncio.sleep(0.12)
  await play(35)
  for i in range(3):
    await play(4); await t.shot(f'air-hockey' if i==0 else f'air-hockey-{i}',0)
  print((await t.view())['score'])

async def yacht(t):
  await t.open(); await t.start('yacht')
  want=['ones','twos','threes','fours','fives','sixes','threeKind','fourKind','fullHouse','smallStraight','largeStraight','yacht','chance']
  def pts(c,d):
    k=Counter(d); s=sum(d); m=max(k.values())
    up=want.index(c)+1
    if up<=6: return (k[up]*up)*1.6
    run=lambda n:any(all(x+i in k for i in range(n)) for x in range(1,7))
    return {'threeKind':s if m>=3 else 0,'fourKind':s if m>=4 else 0,'fullHouse':25 if sorted(k.values())==[2,3] else 0,'smallStraight':30 if run(4) else 0,'largeStraight':40 if run(5) else 0,'yacht':50 if m==5 else 0,'chance':s*.6}[c]
  async def turn():
    v=await t.view(); n=t.by[v['current']]
    for r in range(3):
      await t.act(n,{'type':'roll'}); v=await t.view()
      d=v['dice']; top=Counter(d).most_common(1)[0][0]
      if r<2:
        for i in range(5): await t.act(n,{'type':'hold','index':i,'value':d[i]==top})
    v=await t.view(); card=v['cards'][t.pids[n]]
    best=max([c for c in want if c not in card],key=lambda c:(pts(c,v['dice']),-want.index(c)))
    await t.act(n,{'type':'score','cat':best},False)
  for i in range(32): await turn()
  v=await t.view(); n=t.by[v['current']]
  for r in range(2):
    await t.act(n,{'type':'roll'}); d=(await t.view())['dice']; top=Counter(d).most_common(1)[0][0]
    for i in range(5): await t.act(n,{'type':'hold','index':i,'value':d[i]==top})
  await t.shot('yacht',5)

async def seabattle(t):
  await t.open(['Ada','Max']); await t.start('seabattle',{},['Ada','Max'])
  lens={'carrier':5,'battleship':4,'cruiser':3,'submarine':3,'destroyer':2}
  for n in ['Ada','Max']:
    taken=set(); ships=[]
    for i,L in lens.items():
      while True:
        h=random.random()<.5; r=random.randrange(10 if h else 11-L); c=random.randrange(11-L if h else 10)
        cells=[r*10+c+(k if h else 10*k) for k in range(L)]
        if not taken&set(cells): break
      taken|=set(cells); ships.append({'id':i,'cells':cells})
    await t.act(n,{'type':'place','ships':ships},False)
  left={n:random.sample(range(100),100) for n in ['Ada','Max']}
  for k in range(52):
    v=await t.view()
    n=t.by.get(v.get('current'))
    if not n or v.get('finished'): await asyncio.sleep(.5); continue
    await t.act(n,{'type':'fire','at':left[n].pop()},False); await asyncio.sleep(.2)
  await t.shot('sea-battle',5)

async def wordtiles(t):
  await t.open(); await t.start('wordtiles')
  words=set(w.strip().upper() for w in open('/home/claude/work/GameNight2/data/words.txt') if not w.startswith('#'))
  common=[w for w in words if 3<=len(w)<=7]; random.shuffle(common)
  # ordinary words first
  eng=[w.strip().upper() for w in open('/home/claude/work/GameNight2/data/doodle-words.txt') if w.strip().isalpha()]
  moves=0
  for turn in range(24):
    v=await t.view(); 
    if v.get('finished') or moves>=13: break
    n=t.by[v['current']]; pv=await t.view(n); b=pv['board']; rack=pv.get('rack') or pv.get('tiles')
    L=lambda r,c: b[r][c]['l'] if 0<=r<15 and 0<=c<15 and b[r][c] else None
    empty=not any(x for row in b for x in row)
    have=Counter(x['l'] for x in rack)
    cand=[w for w in eng if 3<=len(w)<=7 and w in words]; random.shuffle(cand)
    cand.sort(key=len,reverse=True); cand+=[w.strip().upper() for w in open('/home/claude/work/scripts/plain.txt')]
    done=False; tried=0
    for w in cand:
      if done: break
      spots=[(r,c,h) for h in (1,0) for r in range(15) for c in range(15)]; random.shuffle(spots)
      if sum((Counter(w)-have).values())>2: continue
      for r,c,h in spots:
        dr,dc=(0,1) if h else (1,0)
        er,ec=r+dr*(len(w)-1),c+dc*(len(w)-1)
        if er>14 or ec>14 or L(r-dr,c-dc) or L(er+dr,ec+dc): continue
        need=[];ok=True;touch=False
        for i,ch in enumerate(w):
          y,x=r+dr*i,c+dc*i; e=L(y,x)
          if e:
            if e!=ch: ok=False;break
            touch=True; continue
          need.append((y,x,ch))
          pr,pc=dc,dr
          s=ch; k=1
          while L(y-pr*k,x-pc*k): s=L(y-pr*k,x-pc*k)+s;k+=1
          k=1
          while L(y+pr*k,x+pc*k): s+=L(y+pr*k,x+pc*k);k+=1
          if len(s)>1:
            touch=True
            if s not in words: ok=False;break
        if not ok or not need or Counter(a[2] for a in need)-have: continue
        if empty:
          if not any(y==7 and x==7 for y,x,_ in need): continue
        elif not touch: continue
        pool=list(rack); pl=[]
        for y,x,ch in need:
          tile=next(q for q in pool if q['l']==ch); pool.remove(tile); pl.append({'id':tile['id'],'r':y,'c':x})
        tried+=1
        if await t.act(n,{'type':'play','placements':pl}): done=True; moves+=1; print(n,w); break
        if tried>30: break
    if not done: await t.act(n,{'type':'swap','ids':[x['id'] for x in rack]}) or await t.act(n,{'type':'pass'})
  await t.shot('word-tiles',5)

async def wildcards(t):
  await t.open(); await t.start('wildcards',{'bots':0})
  k=0
  for i in range(40):
    v=await t.view()
    if v.get('finished'): break
    n=t.by[v['current']]; pv=await t.view(n)
    if k>=14 and len(pv['hand'])>=3 and pv['phase']=='play': break
    col=Counter(c['c'] for c in pv['hand'] if c['c']!='w').most_common(1)
    col=col[0][0] if col else 'r'
    if pv['phase']=='color': await t.act(n,{'type':'color','color':col}); continue
    if pv['playable']:
      cid=pv['playable'][0]
      await t.act(n,{'type':'play','id':cid,'color':col},False); k+=1
      if len(pv['hand'])==2: await t.act(n,{'type':'call'})
    elif pv['phase']=='drawn': await t.act(n,{'type':'keep'})
    else: await t.act(n,{'type':'draw'})
    await asyncio.sleep(.2)
  await t.shot('wild-cards',4)

async def blackjack(t):
  await t.open(); await t.start('blackjack',{'bots':0})
  for attempt in range(3):
    for n,a in zip(N,[100,50,250,150]): await t.act(n,{'type':'bet','amount':a},False)
    await asyncio.sleep(5)
    for i in range(8):
      v=await t.view()
      if v['phase']!='play' or not v['turn']: break
      n=t.by[v['turn']['pid']]
      if n=='Theo': break
      h=v['hands'][t.pids[n]]; print(n,json.dumps(h)[:120])
      tot=(h[0] if isinstance(h,list) else h).get('total',17)
      await t.act(n,{'type':'hit' if tot<15 else 'stand'}); await asyncio.sleep(1)
    v=await t.view()
    if v['phase']=='play': break
    await asyncio.sleep(12)
  await t.shot('blackjack',4)

async def quizboard(t):
  await t.open(); await t.start('quizboard',{'pace':'relaxed'})
  cells=[(c,r) for c in range(6) for r in range(4)]; random.shuffle(cells); done=0
  for i in range(300):
    v=await t.view(); ph=v['phase']
    if ph=='pick':
      if done>=9: break
      n=t.by[v['chooser']]
      while cells:
        c,r=cells.pop()
        if c<len(v['board']) and await t.act(n,{'type':'pick','c':c,'r':r}): done+=1; break
    elif ph=='buzz':
      free=[n for n in N if t.pids[n] not in v['locked']]
      if free: await t.act(random.choice(free),{'type':'buzz'})
    elif ph=='answer':
      await asyncio.sleep(1); ch=None
      for line in open('/home/claude/work/GameNight2/data/quiz-bank.txt'):
        p=[x.strip() for x in line.split('|')]
        for k,x in enumerate(p):
          if x==v['clue']['q'] and len(p)>k+1: ch=v['clue']['choices'].index(p[k+1]) if p[k+1] in v['clue']['choices'] else None
      if ch is None or done%5==2: ch=random.randrange(4)
      await t.act(t.by[v['answerer']],{'type':'answer','choice':ch})
    elif ph=='wager': await t.act(t.by[v['chooser']],{'type':'wager','amount':300})
    await asyncio.sleep(1)
  print('clues',done)
  await t.shot('quiz-board',4)

async def connectfour(t):
  await t.open(['Ada','Max']); await t.start('connectfour',{'side':'first'},['Ada','Max'])
  g=[[0]*7 for _ in range(6)]; who=1
  def wins(r,c,p):
    for dr,dc in ((0,1),(1,0),(1,1),(1,-1)):
      n=1
      for s in (1,-1):
        k=1
        while 0<=r+dr*k*s<6 and 0<=c+dc*k*s<7 and g[r+dr*k*s][c+dc*k*s]==p: n+=1;k+=1
      if n>=4: return True
  for m in range(19):
    v=await t.view(); n=t.by[v['current']]
    cols=[3,2,4,3,3,2,4,1,5][m:m+1]+random.sample(range(7),7)
    for c in cols:
      r=next((r for r in range(5,-1,-1) if not g[r][c]),None)
      if r is None or wins(r,c,who): continue
      await t.act(n,{'type':'drop','col':c},False); g[r][c]=who; break
    who=3-who; await asyncio.sleep(.4)
  await t.shot('connect-four',4)

async def spinsolve(t):
  await t.open(); await t.start('spinsolve')
  letters=list('TSNRLHDCMPGBFYWKVXZJQ'); vow=list('EAOIU')
  for i in range(60):
    v=await t.view(); 
    cells=[c for row in v['board'] for c in row if c is not None]
    shown=sum(1 for c in cells if c)/len(cells)
    if v['phase']=='turn' and shown>=.45 and max(v['bank'].values())>0: break
    n=t.by[v['current']]
    if v['phase']=='turn':
      if v['bank'][t.pids[n]]>=250 and vow and random.random()<.35: await t.act(n,{'type':'vowel','letter':vow.pop(0)})
      else: await t.act(n,{'type':'spin'}); await asyncio.sleep(5)
    elif v['phase']=='letter' and letters: await t.act(n,{'type':'letter','letter':letters.pop(0)})
    await asyncio.sleep(1.5)
  await t.shot('spin-solve',5)
