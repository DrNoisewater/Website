# Runs the real Headsup web app with invented drive and weather data (TomTom/open-meteo are blocked here).
import sys, time, random, json, zlib
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
sys.path.insert(0, '/home/claude/work/Headsup')
from headsup.config import load
from headsup.engine import Engine
from headsup.notify import Notifier
from headsup.status import App, serve
from headsup.store import Store
from headsup.tomtom import TomTom, Route, Holdup
from headsup.weather import Weather
random.seed(4)
BASE={'200':(24,'Route 4'),'300':(33,'Route 9'),'400':(14,'Route 2')}
class Fake(TomTom):
    def geocode(self, a): return (40.0+int(a[:3])/10000, -83.0, a)
    def routes(self, o, d, alternatives=2):
        k=str(round((max(o[0],d[0])-40)*10000)); m,via=BASE.get(k,(20,'Route 4'))
        extra={'200':11,'300':1,'400':4}.get(k,0)
        h=[Holdup(via,'a crash',extra*60)] if extra>8 else []
        return [Route((m+extra)*60, m*60, (m-4)*60, extra*60, m*900, via, h),
                Route((m+extra+3)*60, (m+3)*60, m*60, 0, m*950, 'Route 7')]
def wx(url):
    t=[];day=datetime.now(ZoneInfo('America/New_York')).replace(hour=0)
    for d in range(2):
        t+=[(day+timedelta(days=d)).strftime('%Y-%m-%d')+'T%02d:00'%h for h in range(24)]
    n=len(t)
    return {'hourly':{'time':t,'weather_code':[2]*n,'temperature_2m':[38]*n,'precipitation_probability':[10]*n,'snowfall':[0]*n,'precipitation':[0]*n,'is_day':[1]*n,'wind_gusts_10m':[12]*n}}
cfg=load('/home/claude/work/hs/config.toml')
store=Store(cfg.settings.data_dir)
def build(c): return Engine(c, Fake(c.tomtom_key), Notifier(c, on_sent=store.log_sent), store, Weather(fetch=wx))
e=build(cfg); e.resolve()
tz=ZoneInfo(cfg.settings.timezone); now=datetime.now(tz)
for key in e.routes():
    base=BASE.get({'office':'200','studio':'300','gym':'400'}[key.split('~')[0]])[0]
    hour={'office':7,'studio':8,'gym':18}[key.split('~')[0]]
    if key.endswith('~home'): hour=17
    for d in range(1,22):
        day=now-timedelta(days=d)
        if day.weekday()>4: continue
        bump=random.choice([0,0,0,1,1,2,2,3,5,12])
        for mm in range(0,120,10):
            w=day.replace(hour=hour-1,minute=0)+timedelta(minutes=mm)
            v=base+random.randint(-1,2)+int(bump*max(0,1-abs(mm-60)/60))
            store.add_sample(w,key,v*60,base*60)
for key in e.routes(): e.check_place(key, now)
app=App('/home/claude/work/hs/config.toml', build, engine=e)
app.auth.set_password('local-sample-only-'+str(random.random()))
open('/home/claude/work/hs/session','w').write(app.auth.new_session())
serve(app, 8712)
while True: time.sleep(60)
