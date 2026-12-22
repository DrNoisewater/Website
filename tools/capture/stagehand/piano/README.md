# The piano films

How the headset film (`piano-vr.mp4`), the on-screen piano film (`song-piano.mp4`) and the four levels (`level-*.mp4`) were made. Set `STAGEHAND` to the folder with Stagehand's code before running them again.

Everything on screen is Stagehand itself. The song is `song/song.json`, the arrangement is the one Stagehand wrote for it (`app-parts.json`), and a pretend piano plays it.

| File | What it does |
| --- | --- |
| `demo.js` | Hands the demo song to Stagehand's own test page (`test/e2e/ui3-chromium.js`) |
| `pc.js` | Opens the song on the piano there. `DO=parts` saves the arrangement at all four levels, `DO=ghost` takes the ghost's picture, `DO=film` films the screen, one frame at a time |
| `xr-entry.js`, `room.mjs` | Meta's pretend Quest 3 (`iwer` and `@iwer/sem`, both MIT) and its made-up music studio, with a piano whose keys are the real size |
| `headset.js`, `seat.txt` | Stagehand's headset view inside it, filmed one frame at a time, and how the head moves |
| `piano.js` | Stagehand's recorded grand playing each level. The film's bass and drums are the ones in `src/audio/` |

The films on the page play the hardest part: run both with `LEVEL=expert` (they start on Medium otherwise).
