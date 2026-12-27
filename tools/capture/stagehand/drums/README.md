# Drum films and pictures

How the drum films, the guitar, bass and singing films, the two silent drum loops and the Stagehand drum pictures were made. Every picture is the real app, stepped one frame at a time, with every note hit. The songs are "Discipline" by Nine Inch Nails (CC BY-NC-SA 3.0 US, seconds 47.2 to 78.7) and "Code Monkey" by Jonathan Coulton (CC BY-NC 3.0, seconds 44.4 to 70.4).

**Nothing from the song files belongs in this repository:** not the files, their sound, stems or note data. `SONGS` and `WORK` are folders outside it. `SONGS` holds `nin.psarc`, `joco.psarc`, the decoded recordings and each `drums.json` (`{notes, by}`, the Chorus Encore chart).

Set `STAGEHAND` to a clone of Stagehand. `run.sh` adds its own copy of the test harness there.

| File | What it makes |
|---|---|
| `films.sh SONGS WORK name...` | Films with sound, poster and button picture: `discipline-{drums,guitar,bass}`, `monkey-{drums,guitar,sing}`. A dry run goes first and stops on any missed note. For `monkey-sing`, `VOCALS` is the vocals stem of the whole song and `TRACK` what `singer.mjs` read off it |
| `singer.mjs` | The singer's tune, read with Stagehand's Singer reader add-on. **Never film singing with the built-in reader:** it took this singer for an octave higher or lower every other word, and the owner found the film sloppy. The voice in the film is the singer's own pitch, on the Easy level (one straight bar for each word) |
| `highway.cjs`, `neck.cjs` | The drum highway; guitar, bass, singing and the score card (`DO=card`). `DO=test AT=..` for stills, `MENU=1` for the drums menu, `PARTOUT=` for the headset's drum part |
| `film.sh`, `loop.py`, `loops.sh` | Frames to film; the silent loops in `src/img/stage/` |
| `drumpage.cjs` | The Drums page: the drawn kit and your own beat on its road, with a made-up beat |
| `songtone.cjs` | The rig showing a tone read from the song (`TITLE`, `TONE`) |
| `drumsvr.cjs`, `drumsvr-hands.js` | `drums-vr.jpg`: the headset in Meta's pretend Quest 3 (`xr.js` and `studio.glts` as in `../piano/README.md`); pass the second file as `EVAL` |

The pictures in `shots/` are crops of these stills.
