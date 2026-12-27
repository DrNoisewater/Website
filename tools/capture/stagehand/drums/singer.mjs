// Reads a singer's tune with Stagehand's own Singer reader (rmvpe.js and rmvpe.onnx), outside the browser because it's many times faster there.
//   STAGEHAND=clone ORT=/path/node_modules/onnxruntime-node node singer.mjs VOCALS.wav rmvpe.onnx OUT.json     (OUT stays outside this repository)
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
const [wav, model, out] = process.argv.slice(2), ort = createRequire(import.meta.url)(process.env.ORT);
const { trackWithModel, SR } = await import(process.env.STAGEHAND + '/src/renderer/js/rmvpe.js');
const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', wav, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }).stdout;
const s = await ort.InferenceSession.create(model), run = async (m, n) => (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', m, [1, 128, n]) }))[s.outputNames[0]].data;
const t = await trackWithModel(new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), run);
fs.writeFileSync(out, JSON.stringify({ t0: t.t0, hop: t.hop, midi: [...t.midi].map(v => Number.isFinite(v) ? +v.toFixed(3) : null), clear: [...t.clear].map(v => +v.toFixed(3)) })); console.log('frames', t.midi.length);
