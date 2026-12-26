"""Make test/e2e/film-harness-piano.js in a Stagehand clone: its own test page, playing a real song file.
   python3 harness.py /path/to/Stagehand
   What it reads when run (nothing of it belongs in this repository):
     SH_ONLY_FOLDER  a folder holding only the song's .psarc     SONG_WAV   its sound, decoded (48 kHz)
     SH_AUDIO_SECS   its length in whole seconds                 VOC_WAV    its singer alone, if split
     SINGER_MODEL    Stagehand's singer reader (rmvpe.onnx)      PARTS_DIR  where piano parts are kept between runs"""
import sys
root = sys.argv[1]
s = open(root + '/test/e2e/ui3-chromium.js').read()
def swap(a, b, n=1):
    global s
    assert s.count(a) >= 1, a
    s = s.replace(a, b, n)
swap("u === '/song.wav' ? songWav", "u === '/song.wav' ? (process.env.SONG_WAV || songWav) : u === '/vocals.wav' ? process.env.VOC_WAV : u === '/rmvpe.onnx' ? process.env.SINGER_MODEL")
swap("'stems.formats': () => library", "'stems.formats': () => [] && library")
swap("'stems.status': async (id) => (", "'stems.status': async (id) => (process.env.VOC_WAV ? { state: 'ready', model: 'htdemucs_6s', format: 'wav', sampleRate: 48000, frames: 48000 * SECS, stems: [{ name: 'vocals', url: '/vocals.wav' }] } : { state: 'none' }),\n    'stems.unused': async (id) => (")
swap("  const API = {\n", "  const API = {\n    'singer.status': () => ({ installed: true, size: 361688443 }),\n")
swap("dir: path.join(tmp, 'PianoParts')", "dir: process.env.PARTS_DIR || path.join(tmp, 'PianoParts')")
swap("'--enable-unsafe-swiftshader'] });", "'--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });")
swap("viewport: { width: 1600, height: process.env.SH_PICTURES311?1100:950 } });", "viewport: { width: +process.env.W||1280, height: +process.env.H||800 } });")
open(root + '/test/e2e/film-harness-piano.js', 'w').write(s)
