# The piano films

How `monkey-piano.mp4` (the screen), `piano-vr.mp4` (the headset), the four levels (`level-*.mp4`) and the front page's `stage/piano*.mp4` were made. The song is "Code Monkey" by Jonathan Coulton (CC BY-NC 3.0), seconds 44.4 to 70.4, from a song file that is **not** in this repository. Nothing read from that file belongs here: not its sound, stems, words or the note data Stagehand writes from it. Work in a folder outside the repository.

Everything on screen is Stagehand itself: it arranges the song as it does for any song (its Pianist, with the singer reader reading the split-off vocals), and a pretend piano plays it.

| File | What it does |
| --- | --- |
| `run.sh`, `harness.py`, `pc.cjs` | Opens the real song on the piano in Stagehand's own test page. `DO=parts` saves the arrangement at all four levels, `DO=test` takes stills, `DO=film` films the screen one frame at a time (`LEVEL`, `FROM`, `FRAMES`). The level films are four bars from 47.8 |
| `piano.cjs` | Stagehand's recorded grand playing a stretch of each level |
| `mix.py` | Puts the song's own drums and bass behind the grand |
| `xr-entry.js`, `room.mjs` | Meta's pretend Quest 3 (`iwer` and `@iwer/sem`, both MIT) and its made-up music studio, with a piano whose keys are the real size. Build with `esbuild --bundle --outfile=xr.js`, and `node room.mjs` |
| `headset.cjs`, `seat.txt` | Stagehand's headset view inside it, filmed one frame at a time, and how the head moves. `WORDS` is a list of `{t,d,text,line}`; the room gives way to the stage halfway (`SWITCH`) |
| `../../stage/piano.cjs`, `piano-enc.py` | The front page's silent loops: the stage with the whole keyboard, filmed tall and cut just under the keys |

What `run.sh` needs is written at the top of it. The singer reader is the add-on Stagehand downloads (`rmvpe.onnx`), and the stems come from `engine/stagehand_stems.py`.

`demo.js` and `bass.json` are the old demo song, still used by `../../stage/stagehand-harness.py`.

The camera used for the front page: tall `W=1080 H=1600 CAM='{"x":0,"y":0.95,"z":1.12,"pitch":-0.27,"fov":1.35}'`, cut to 1320 rows ending at 1340; wide `W=1600 H=1200 CAM='{"x":0,"y":0.55,"z":0.66,"pitch":-0.3,"fov":1.2}'`, cut to 1000 rows ending at 1066.
