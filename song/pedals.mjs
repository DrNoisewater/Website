// The pedals you can hear on the page. Each one is Stagehand's own pedal (rig-dsp.wasm) with a short guitar line played through it,
// then one of Stagehand's amps and a recorded speaker cabinet. The guitar is real: single notes from Emilyguitar (Karoryfer Samples, CC0).
//   STAGEHAND=/path/to/Stagehand SAMPLES=/path/to/samples node pedals.mjs ../src/audio/pedals [only these...]
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const SH = process.env.STAGEHAND + '/src/renderer/', NOTES = process.env.SAMPLES + '/karoryfer.emilyguitar/notes/', OUT = process.argv[2], only = process.argv.slice(3), SR = 96000;
const G = JSON.parse(fs.readFileSync(SH + 'data/gear2014.json')); fs.mkdirSync(OUT, { recursive: true });
const pcm = (f, ch = 1) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', String(ch), '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1e9 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

/* ---- the guitar: the nearest recording, moved to the note ---- */
const PC = { c: 0, db: 1, d: 2, eb: 3, e: 4, f: 5, gb: 6, g: 7, ab: 8, a: 9, bb: 10, b: 11 }, shelf = {}, cache = {}; let turn = 0;
for (const f of fs.readdirSync(NOTES)) { const m = /^([a-g]b?)(\d)_(p|mp|mf|f)_rr(\d)\.wav$/.exec(f); if (m) ((shelf[PC[m[1]] + 12 * (+m[2] + 1)] ??= {})[m[3]] ??= []).push(f); }
const note = (y, t, d, midi, vel, o = {}) => { const k = +Object.keys(shelf).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0], fs_ = shelf[k][vel] || shelf[k].mf, f = fs_[turn++ % fs_.length], x = cache[f] ||= pcm(NOTES + f);
  const n = Math.round((d + .06) * SR), a = Math.round(t * SR), rel = Math.round((o.mute ? .02 : .05) * SR); let pos = 0;
  for (let i = 0; i < n && a + i < y.length; i++) { const s = i / SR, bend = o.bend ? o.bend * Math.min(1, Math.max(0, (s - .08) / .16)) : 0, vib = o.vib ? .22 * Math.sin(2 * Math.PI * 5.4 * s) * Math.min(1, Math.max(0, (s - .35) / .4)) : 0;
    const j = pos | 0, r = pos - j; if (j + 1 >= x.length) break; y[a + i] += (x[j] * (1 - r) + x[j + 1] * r) * (o.mute ? Math.exp(-s / .07) * 1.3 : 1) * Math.min(1, (n - i) / rel); pos += 2 ** ((midi - k + bend + vib) / 12); } };

/* ---- the engine ---- */
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(SH + 'worklets/rig-dsp.wasm')), {}).exports, need = x.mem_needed(); if (need > x.memory.buffer.byteLength) x.memory.grow(Math.ceil((need - x.memory.buffer.byteLength) / 65536));
const FIRST = ['Quack', 'Croak', 'Caterwaul', 'Blorp', 'Gobble', 'Slug', 'Boing', 'Gremlin', 'Invader', 'Confetti', 'Blender', 'Fossil', 'Charmer', 'Haunt'];
const LATER = ['Annwn', 'Apoptosis', 'Bifrost', 'BluePrince', 'Claude', 'DejaVu', 'Duat', 'EventHorizon', 'Fenrir', 'Inanna', 'Janus', 'Kitsune', 'Kukulkan', 'Long', 'Maui', 'Mimic', 'Molt', 'Nataraja', 'Nothing', 'Olympus', 'Ouroboros', 'Parasite', 'Reliquary', 'Seance', 'Severed', 'Shango', 'Tezcatl', 'Veles', 'WhoAreYou', 'Wukong', 'Anansi', 'Glitchcraft', 'Hermes', 'Icarus', 'Mothball', 'Phoenix', 'Raijin', 'Saturn', 'Selene', 'Sustaint', 'Mouthpiece', 'ChopShop', 'Howlback', 'Carousel'];
const HOLD = 11, LATCH = 13, TEMPO = 14, WORD = 15, VAL = 79; // where the foot switches live in the engine
const gear = (slot, key, kn = {}) => { for (const n in kn) if (!G[key].k.some(k => k[0] === n)) throw Error(`${key} has no ${n}`); return `gear\t${slot}\t${key}\n` + G[key].k.filter(k => !k[5]?.live).map(([n, , lo, hi, d]) => `k\t${n}\t${n in kn ? kn[n] : d}\t${lo}\t${hi}\n`).join(''); };
const AMP = { clean: ['Amp_TW40', { Gain: 22 }, '1x12_open'], loud: ['Amp_MarshallJCM800', { PreAmp: 58, Bass: 50, Mid: 64, Treble: 52, Presence: 38 }, '4x12_slant'] };
const run = (name, p) => { const key = 'Pedal_' + name, B = 60 / (p.bpm || 110), last = Math.max(...p.play.map(q => (q[0] + q[1]) * B)), len = last + (p.tail ?? .9), y = new Float32Array(Math.ceil(len * SR));
  for (const [t, d, ns, vel = 'mf', o = {}] of p.play) [].concat(ns).forEach((m, i) => note(y, .03 + t * B + i * (o.roll ?? .012), d * B, m, vel, o));
  const [amp, knobs, box] = AMP[p.amp || 'clean']; if (!x.init(SR)) throw Error('init');
  for (let i = HOLD; i < VAL + 64; i++) x.param(i, 0); x.param(TEMPO, p.bpm || 110);
  const spec = Buffer.from('kind\tguitar\n' + (p.after ? gear('amp', amp, knobs) + gear('post', key, p.set) : gear('pre', key, p.set) + gear('amp', amp, knobs)) + '\0');
  new Uint8Array(x.memory.buffer, x.buf_spec(), spec.length).set(spec); if (!x.build(0)) throw Error('build ' + name);
  let ir = pcm(SH + `data/cabs/${box}.wav`).subarray(0, 8000), e = 0; for (const v of ir) e += v * v; e = Math.sqrt(e); new Float32Array(x.memory.buffer, x.buf_ir(), ir.length).set(ir.map(v => v / e)); x.set_ir(0, ir.length); x.select(0);
  const out = new Float32Array(y.length * 2), n = 128, bit = FIRST.indexOf(name) + 1, slot = LATER.indexOf(name) + 15; let was = null;
  for (let a = 0; a < y.length; a += n) { const beat = a / SR / B, foot = p.foot ? p.foot(beat) : 0;
    if (foot !== was) { was = foot; if (bit) x.param(name === 'Haunt' ? LATCH : HOLD, foot ? 1 << bit : 0); else x.param(name === 'Carousel' ? VAL + slot : WORD + slot, foot); }
    const i = new Float32Array(x.memory.buffer, x.buf_in(), n), l = new Float32Array(x.memory.buffer, x.buf_l(), n), r = new Float32Array(x.memory.buffer, x.buf_r(), n); for (let k = 0; k < n; k++) i[k] = (y[a + k] || 0) * (p.gain || .8);
    x.process(n); for (let k = 0; k < n && a + k < y.length; k++) { out[2 * (a + k)] = l[k]; out[2 * (a + k) + 1] = r[k]; } }
  let top = 0; for (const v of out) { if (!Number.isFinite(v)) throw Error(name + ' broke'); top = Math.max(top, Math.abs(v)); }
  const f = `${OUT}/${name.toLowerCase()}.mp3`, raw = Buffer.from(out.buffer), chain = `volume=${(.5 / top).toFixed(5)},highpass=f=45`, inp = ['-y', '-hide_banner', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-'];
  /* every pedal ends up about as loud as the others */
  execFileSync('ffmpeg', [...inp, '-v', 'error', '-af', `${chain},loudnorm=I=-17:TP=-1.5:LRA=11,afade=t=out:st=${(len - .5).toFixed(2)}:d=0.5`, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '112k', f], { input: raw, maxBuffer: 1e9 });
  console.log(name.padEnd(13), len.toFixed(1) + ' s', 'peak', top.toFixed(3), Math.round(fs.statSync(f).size / 1024) + ' KB'); };

/* ---- what each one plays: [beat, how long, note or chord, how hard] ---- */
const every = (n, gap, len, m, vel, o) => Array.from({ length: n }, (_, i) => [i * gap, len, Array.isArray(m) && !o?.chord ? m[i % m.length] : m, vel, o]), on = (a, b) => t => t >= a && t < b ? 1 : 0;
const P = {
  /* mouths */
  Quack: { bpm: 104, set: { Beak: 78, Sens: 78, Mix: 100 }, play: [[0, .2, 52, 'f'], [.5, .15, 52], [.75, .2, 55, 'f'], [1.25, .2, 57], [1.5, .2, 55, 'f'], [2, .45, 52, 'f'], [2.75, .2, 50], [3, .7, 52, 'f'], [4, 1.8, [52, 59, 64, 67], 'f']], foot: on(4, 9) },
  Croak: { bpm: 100, set: { Throat: 62, Hop: 9, Depth: 100, Mix: 100 }, play: [[0, .8, 40, 'f'], [1, .8, 40, 'f'], [2, .8, 43, 'f'], [3, .4, 45, 'f'], [3.5, 1.8, 40, 'f']], tail: .4 },
  Gobble: { bpm: 126, gain: 1.1, set: { Vowel: 2, Sens: 100, Rate: 8, Mix: 100 }, play: [...[0, .25, .5, .75].map(t => [t, .22, 57, 'f']), [1, .9, 62, 'f'], ...[2.5, 2.75, 3, 3.25].map(t => [t, .22, 57, 'f']), [3.5, .9, 64, 'f'], ...[5, 5.25, 5.5, 5.75].map(t => [t, .22, 60, 'f']), [6, 1.4, 57, 'f']], tail: .4 },
  Blorp: { bpm: 92, set: { 'Mouth X': 50, 'Mouth Y': 55, Orbit: 2.6, Wobble: 85, 'Talk/Auto': 1, Mix: 100 }, play: [[0, .95, 45, 'f'], [1, .95, 48, 'f'], [2, .95, 50, 'f'], [3, 2, 45, 'f']], tail: .4 },
  Caterwaul: { bpm: 110, set: { Meow: 7, Purr: 45, Tail: 750, Mix: 100 }, play: [[0, 1.7, 69, 'f'], [2, 1.7, 72, 'f'], [4, 2.4, 67, 'f']], tail: .5 },
  /* synths and monsters */
  Gremlin: { bpm: 100, set: { Bite: 85, Glide: 90, Sub: 85, Root: 80, Fifth: 45, Mix: 100 }, play: [[0, .9, 40, 'f'], [1, .45, 40, 'f'], [1.5, .45, 43, 'f'], [2, .9, 45, 'f'], [3, .45, 43, 'f'], [3.5, 2.2, 40, 'f']], tail: .3 },
  Invader: { bpm: 120, set: { Voice: 3, Filter: 5200, Speed: 10, Mix: 100 }, play: [[0, 1.9, 57, 'f'], [2, 1.9, 53, 'f'], [4, 1.9, 55, 'f'], [6, 2, 57, 'f']], tail: .3 },
  Parasite: { bpm: 100, set: { Host: 25, Creature: 100, Hunger: .9, Voice: 0, 'Tame/Feral': 1 }, play: [[0, 3.4, 45, 'f'], [3.6, 3.6, 41, 'f']], tail: .4 },
  Fenrir: { bpm: 108, amp: 'loud', set: { Bite: 95, Growl: 60, Howl: 12, Restrain: 5, Bind: 100 }, play: [[0, .45, 40, 'f'], [.5, .2, 40, 'f', { mute: 1 }], [.75, .2, 40, 'f', { mute: 1 }], [1, .45, 43, 'f'], [1.5, .45, 45, 'f'], [2, 1.9, 57, 'f'], [4, .45, 40, 'f'], [4.5, 2.4, 62, 'f']], foot: t => (t > 2.2 && t < 3.3) || (t > 4.8 && t < 6.2) ? 1 : 0, tail: .3 },
  Olympus: { bpm: 88, set: { Thunder: 100, Sky: 80, Storm: 8, Echo: 45, Cloud: 65 }, play: [[0, 1.4, [40, 47], 'f'], [1.5, .45, [43, 50], 'f'], [2, 3, [45, 52], 'f']], foot: on(2, 4.2), tail: 1.4 },
  Saturn: { bpm: 104, set: { Orbit: 62, Wobble: 55, Tilt: 70, 'Low/High': 1 }, play: [[0, .9, 52, 'f'], [1, .9, 59, 'f'], [2, .9, 64, 'f'], [3, .45, 62, 'f'], [3.5, 2, 57, 'f']], tail: .4 },
  /* pitch and harmony */
  Boing: { bpm: 112, set: { Interval: 3, Rise: 110, Fall: 260 }, play: [[0, 1.95, 52, 'f'], [2, 1.95, 50, 'f'], [4, 2.8, 52, 'f']], foot: t => t < 6 && t % 1 >= .25 && t % 1 < .62 ? 1 : 0, tail: .3 },
  Charmer: { bpm: 96, set: { Key: 2, Buzz: 100, Drone: 95, 'Min/Maj': 1, Mix: 100 }, play: [[0, .5, 64, 'f'], [.5, .25, 65], [.75, .25, 68], [1, .5, 69, 'f'], [1.5, .25, 68], [1.75, .25, 65], [2, .95, 64, 'f'], [3, .25, 71], [3.25, .25, 69], [3.5, .25, 68], [3.75, .25, 65], [4, 2.2, 64, 'f', { vib: 1 }]] },
  Haunt: { bpm: 100, set: { Low: 80, Mid: 80, High: 85, Spin: 90, Mix: 100 }, play: [[0, 1.95, [45, 57, 60, 64]], [2, 1.95, [41, 53, 57, 60]], [4, 2.9, [40, 56, 59, 64]]], foot: on(3, 99), tail: .4 },
  Anansi: { bpm: 104, set: { Rate: 3, Gate: 65, Pattern: 2, Octaves: 2 }, play: [[0, 3.95, 57, 'f'], [4, 3.6, 53, 'f']], foot: () => 1, tail: .3 },
  /* echoes, freezes and rooms */
  Confetti: { bpm: 110, after: 1, set: { Pitch: 7, Echo: 150, Chaos: 85, Mix: 60 }, play: [[0, .25, 64, 'f'], [.5, .25, 67, 'f'], [1, .25, 71, 'f'], [2.5, .3, 64, 'f']], foot: on(0, 4), tail: 2 },
  EventHorizon: { bpm: 100, after: 1, set: { Time: 230, Redshift: 3, Mix: 85 }, play: [[0, .4, 76, 'f'], [.5, .4, 71, 'f'], [1, .6, 67, 'f']], foot: on(3.2, 99), tail: 3.2 },
  Kitsune: { bpm: 116, after: 1, set: { ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ['Tail ' + i, 1])), Mask: 75, Drift: 85, Mix: 80 }, play: [[0, .2, 64, 'f'], [1.5, .2, 67, 'f'], [3, .2, 71, 'f'], [4.5, .2, 76, 'f']], foot: on(2.9, 3), tail: 1.3 },
  Fossil: { bpm: 104, set: { Fade: 500, Level: 0 }, play: [[0, 1.4, [45, 52, 57, 60, 64], 'f'], [2.5, .45, 69], [3, .45, 72], [3.5, .45, 76], [4, .95, 74], [5, .45, 72], [5.5, 1.6, 69]], foot: on(.95, 7.4), tail: .8 },
  Blender: { bpm: 108, set: { Mode: 2, Size: 110, Mix: 100 }, play: [[0, .25, 64, 'f'], [.25, .25, 67], [.5, .25, 69], [.75, .25, 71, 'f'], [1, .25, 74], [1.25, .25, 71], [1.5, .25, 69], [1.75, .25, 67, 'f'], [2, .25, 64], [2.25, .25, 62], [2.5, .25, 59], [2.75, .25, 57, 'f'], [3, 1.2, 52, 'f']], foot: on(3.4, 6.6), tail: 1.3 },
  Howlback: { bpm: 100, amp: 'loud', set: { Gain: 10, Onset: .35, Harmonic: 2 }, play: [[0, .45, 55, 'f'], [.5, 6.6, 57, 'f', { vib: 1 }]], tail: .3 },
  Phoenix: { bpm: 100, after: 1, set: { Rise: 1.3, Size: 85, Bloom: 45, Tone: 70, Mix: 90 }, play: [[0, .3, [52, 59, 64, 67], 'f'], [3.2, .3, [48, 55, 60, 64], 'f']], foot: on(3, 99), tail: 2.6 },
  Bifrost: { bpm: 100, after: 1, set: { Realm: 85, Frost: 95, Rift: 25, Mix: 85 }, play: [[0, .8, [50, 57, 62, 66], 'f', { roll: .05 }], [2, .8, [55, 62, 67, 71], 'f', { roll: .05 }]], tail: 3 },
  /* rhythm and shape */
  Slug: { bpm: 92, set: { Rise: 420, Tail: 1600, Sens: 60, 'Single/Flow': 0 }, play: [[0, 1.7, [52, 59], 'f'], [2, 1.7, [55, 62], 'f'], [4, 2.4, [57, 64], 'f']], tail: .4 },
  Raijin: { bpm: 112, set: { Kick: 100, Snare: 95, Clap: 80, Sense: 85, Tone: 42, Mix: 72 }, play: [[0, .4, 45, 'f'], [1, .4, 45, 'f'], [1.5, .3, 48], [2, .4, 50, 'f'], [3, .4, 48, 'f'], [3.5, .3, 45], [4, .4, 45, 'f'], [4.5, .3, 45], [5, .4, 48, 'f'], [6, 1.9, 45, 'f']], foot: on(6.4, 7.8), tail: .5 },
  Icarus: { bpm: 116, amp: 'loud', set: { Rate: .35, Depth: 95, Feedback: 88, Manual: 62 }, play: [...[0, .5, 1, 1.5, 2, 2.5, 3, 3.5].map((t, i) => [t, .45, i < 4 ? [45, 52, 57] : [43, 50, 55], 'f']), [4, 4, [45, 52, 57], 'f']], foot: on(4.2, 7), tail: .3 },
  Glitchcraft: { bpm: 120, set: { Bits: 4, Rate: 80, Grit: 90, 'Crumble/Shatter': 1 }, play: [[0, .24, 64, 'f'], [.25, .24, 67, 'f'], [.5, .24, 71, 'f'], [.75, .24, 76, 'f'], [1, .45, 74, 'f'], [1.5, .45, 71, 'f'], [2, .24, 62, 'f'], [2.25, .24, 66, 'f'], [2.5, .24, 69, 'f'], [2.75, .24, 74, 'f'], [3, .45, 71, 'f'], [3.5, .45, 67, 'f'], [4, 2, 64, 'f']], tail: .3 },
  Selene: { bpm: 126, after: 1, set: { Depth: 100, Shape: 12, Rate: 2 }, play: [[0, 3.95, [45, 52, 57, 60, 64], 'f'], [4, 4, [41, 48, 53, 57, 60], 'f']], tail: .3 },
  Carousel: { bpm: 100, after: 1, set: { Rise: .5, Balance: 80 }, play: [[0, 1.95, [48, 55, 60, 64, 67], 'f'], [2, 1.95, [45, 52, 57, 60, 64], 'f'], [4, 2.8, [41, 53, 57, 60, 65], 'f']], foot: on(1.8, 99), tail: .4 },
  /* the ones you know: DS-1, RAT, Big Muff, Fuzz Face, Metal Zone, Cry Baby, Phase 90, Carbon Copy, under the names Stagehand gives them */
  Distortion: { bpm: 112, set: { Gain: 66, Tone: 55 }, play: [[0, .45, [40, 47, 52], 'f'], [.5, .2, 40, 'f', { mute: 1 }], [.75, .2, 40, 'f', { mute: 1 }], [1, .45, [43, 50, 55], 'f'], [1.5, .45, [45, 52, 57], 'f'], [2, .2, 40, 'f', { mute: 1 }], [2.25, .2, 40, 'f', { mute: 1 }], [2.5, .45, [48, 55, 60], 'f'], [3, .45, [45, 52, 57], 'f'], [3.5, 2, [40, 47, 52], 'f']], tail: .3 },
  VintageDistortion: { bpm: 104, set: { Gain: 72, Tone: 58 }, play: [[0, .45, 52, 'f'], [.5, .45, 55, 'f'], [1, .7, 57, 'f', { bend: 1 }], [1.75, .22, 55, 'f'], [2, .45, 52, 'f'], [2.5, .45, 50, 'f'], [3, 2.6, 52, 'f', { vib: 1 }]], tail: .3 },
  BuzzOne: { bpm: 84, set: { Gain: 82, Tone: 46 }, play: [[0, .95, [40, 47], 'f'], [1, .45, [43, 50], 'f'], [1.5, .45, [45, 52], 'f'], [2, .95, [38, 45], 'f'], [3, 2.2, [40, 47, 52], 'f']], tail: .4 },
  FuzzWasHe: { bpm: 96, set: { Gain: 78, Tone: 52 }, play: [[0, .45, 57, 'f'], [.5, .45, 60, 'f'], [1, .95, 62, 'f', { bend: 2 }], [2, .45, 60, 'f'], [2.5, .45, 57, 'f'], [3, .45, 55, 'f'], [3.5, 2.2, 57, 'f', { vib: 1 }]], tail: .4 },
  ShredZone: { bpm: 132, set: { Gain: 78, Bass: 4, Mid: -4, Treble: 3 }, play: [...[0, .25, .5, 1, 1.25, 1.5, 2, 2.25, 2.5].map(t => [t, .2, 40, 'f', { mute: 1 }]), [.75, .22, [46, 53], 'f'], [1.75, .22, [45, 52], 'f'], [2.75, .22, [43, 50], 'f'], [3, .45, [41, 48], 'f'], [3.5, .45, [43, 50], 'f'], [4, 2.4, [40, 47, 52], 'f']], tail: .3 },
  USWah: { bpm: 100, set: { 'Auto-Mode': 1, Sensitivity: 82, Speed: 88 }, play: [[0, .2, [52, 59, 64], 'f'], [.5, .12, [52, 59, 64], 'f', { mute: 1 }], [.75, .2, [55, 62, 67], 'f'], [1.25, .2, [52, 59, 64], 'f'], [1.75, .12, [52, 59, 64], 'f', { mute: 1 }], [2, .2, [57, 64, 69], 'f'], [2.5, .2, [55, 62, 67], 'f'], [3, 1.4, [52, 59, 64], 'f']], tail: .4 },
  Phaser: { bpm: 100, after: 1, set: { Rate: 24 }, play: [[0, 1.95, [45, 52, 57, 61, 64], 'f', { roll: .03 }], [2, 1.95, [50, 57, 62, 66], 'f', { roll: .03 }], [4, 2.8, [45, 52, 57, 61, 64], 'f', { roll: .03 }]], tail: .4 },
  AnalogueDelay: { bpm: 100, after: 1, set: { Time: 450, Feedback: 48, Mix: 52 }, play: [[0, .25, 64, 'f'], [.5, .25, 67, 'f'], [1, .25, 71, 'f'], [2, .4, 69, 'f'], [3, .5, 64, 'f']], tail: 2 }
};
for (const [k, p] of Object.entries(P)) if (!only.length || only.includes(k.toLowerCase())) run(k, p);
