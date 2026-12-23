"""Make test/e2e/film-harness.js in a Stagehand clone: its own test page with the demo song in it.
   python3 stagehand-harness.py /path/to/Stagehand"""
import sys, os
root = sys.argv[1]
here = os.path.abspath(os.path.dirname(__file__))
# demo.js lives in a package of another module kind, so it is copied next to the test page
piano = here + '/../stagehand/piano'
demo = root + '/test/e2e/film-demo.js'
d = open(piano + '/demo.js').read()
d = d.replace("__dirname+'/../../../../song/song.json'", repr(os.path.abspath(here + '/../../../song/song.json')))
d = d.replace("D=__dirname+'/'", 'D=' + repr(os.path.abspath(piano) + '/'))
open(demo, 'w').write(d)
s = open(root + '/test/e2e/ui3-chromium.js').read()
def swap(a, b):
    global s
    assert a in s, a
    s = s.replace(a, b, 1)
swap("  const API = {", "  const D = require('./film-demo.js');\n  const API = {")
swap("      const s = library.snapshot();\n", "      const s = library.snapshot();\n      if (!process.env.SH_LISTS) s.songs = [D.song];\n")
swap("    'tab.load': async (id, arr) => {\n", "    'tab.load': async (id, arr) => {\n      if (id === 'demo-song') return { ...D.tab(arr), _for: id };\n")
swap("'tab.list': async (id) => (riffOf", "'tab.list': async (id) => (id === 'demo-song' ? D.song.arrangements : riffOf")
swap("'tab.vocals': (id) => (riffOf", "'tab.vocals': (id) => (id === 'demo-song' ? null : riffOf")
swap("'--enable-unsafe-swiftshader'] });", "'--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });")
swap("viewport: { width: 1600, height: process.env.SH_PICTURES311?1100:950 } });", "viewport: { width: +process.env.W||1280, height: +process.env.H||800 }, deviceScaleFactor: +process.env.DSF||1 });")
# SH_LISTS=1: a library of real song names, for the pictures of the lists (../stagehand/shots-lists.cjs)
swap("  const ids = library.snapshot().songs.map((x) => x.id);\n  for (let d = 0; d < 9;", "  if (process.env.SH_LISTS) require('./film-lists.js').fill({ library, stats });\n  const ids = library.snapshot().songs.map((x) => x.id);\n  for (let d = 0; d < (process.env.SH_LISTS ? 0 : 9);")
swap("  const API = {\n", "  const API = {\n    'coach.data': () => { const c = require('../../src/main/services/coach'); return { runs: c.coachRuns(stats.data.sessions), skills: c.coachSkills(stats.data.sessions), days: c.coachDays(stats.data.sessions), tags: {}, pending: 0 }; },\n    'coach.learn': () => 0,\n")
open(root + '/test/e2e/film-harness.js', 'w').write(s)
