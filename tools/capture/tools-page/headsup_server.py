# The real Headsup web app with made-up places and drive times. Usage: headsup_server.py <copy of Headsup> <work folder>
import sys, time, random, datetime as dt
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
APP, WORK = sys.argv[1], sys.argv[2]
sys.path.insert(0, APP)
from headsup.config import load
from headsup.engine import Engine
from headsup.notify import Notifier
from headsup.status import App, serve
from headsup.store import Store
from headsup.tomtom import TomTom, Route
from headsup.weather import Weather
random.seed(4)
BASE = {'200': 28, '300': 22, '400': 14}
CFG = '''[tomtom]
api_key = "sample"
[settings]
timezone = "America/New_York"
data_dir = "%s/data"
public_url = "http://headsup.example"
[ntfy]
server = "http://127.0.0.1:9"
[home]
address = "100 Sample Lane"
[places.office]
name = "Office"
address = "200 Sample Road"
[places.studio]
name = "Studio"
address = "300 Sample Road"
[places.gym]
name = "Gym"
address = "400 Sample Road"
[[people]]
name = "Me"
ntfy_topic = "headsup-sample"
wake = true
wake_at = "07:00"
trips = [
  { place = "office", days = ["mon","tue","thu"], mode = "arrive", arrive_by = "08:30", lead = 60 },
  { place = "office", direction = "home", days = ["mon","tue","thu"], mode = "arrive", arrive_by = "17:45", lead = 45 },
  { place = "studio", days = ["wed","fri"], mode = "arrive", arrive_by = "10:00", lead = 60 },
  { place = "gym", days = ["sat"], mode = "arrive", arrive_by = "11:00", lead = 45 },
]
''' % WORK
open(WORK + '/config.toml', 'w').write(CFG)
class Fake(TomTom):
    def geocode(self, a): return (40.0 + int(a[:3]) / 10000, -83.0, a)
    def routes(self, o, d, alternatives=2):
        m = BASE.get(str(round((max(o[0], d[0]) - 40) * 10000)), 20)
        return [Route(m * 60, m * 60, (m - 4) * 60, 0, m * 900, 'Route 4')]
def wx(url): raise OSError('no weather in the sample')
cfg = load(WORK + '/config.toml')
store = Store(cfg.settings.data_dir)
def build(c): return Engine(c, Fake('sample'), Notifier(c, on_sent=store.log_sent), store, Weather(fetch=wx))
e = build(cfg); e.resolve()
now = datetime.now(ZoneInfo('America/New_York'))
for d in range(0, 22):
    day = now - timedelta(days=d)
    if d and day.weekday() > 4: continue
    bump = 14 if d == 0 else random.choice([0, 0, 0, 1, 1, 2, 3, 5, 9])
    for mm in range(0, 121, 10):
        w = day.replace(hour=6, minute=30, second=0) + timedelta(minutes=mm)
        rush = max(0, 1 - abs(mm - 70) / 60)
        store.add_sample(w, 'office', int((26 + 7 * rush + random.uniform(-.8, .8) + bump * rush) * 60), 28 * 60)
app = App(WORK + '/config.toml', build, engine=e)
app.auth.set_password('local-sample-only-' + str(random.random()))
open(WORK + '/session', 'w').write(app.auth.new_session())
serve(app, 8712)
while True: time.sleep(60)
