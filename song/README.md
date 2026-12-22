# The demo song

"Drunken Sailor", traditional, arranged for the three films in the Stagehand section. The tune, the words and every note are in `song.py`.

Everything you hear is a real recording or a natural voice:

- **Guitar, bass, drums:** single notes that people really played, from Karoryfer Samples (CC0): [Emilyguitar](https://github.com/sfzinstruments/karoryfer.emilyguitar), [Shinyguitar](https://github.com/sfzinstruments/karoryfer.shinyguitar), [Black And Blue Basses](https://github.com/sfzinstruments/karoryfer.black-and-blue-basses), [Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums)
- **Amps and speakers:** Stagehand's own
- **Singers:** Kokoro voices (Apache 2.0), stretched to the beat and moved onto the tune
- **Piano:** the Salamander Grand inside Stagehand. In the films it plays the part Stagehand arranged (`tools/capture/stagehand/piano/`); the mixer on the page still has the part written in `song.py`

To make it again, put the four sample folders in one place and run:

```bash
export STAGEHAND=/path/to/Stagehand SAMPLES=/path/to/samples KOKORO=/path/to/kokoro-multi-lang-v1_0
python3 song.py            # writes song.json
python3 band.py            # guitar, bass and drums
node amp.mjs               # through the amps
python3 crew.py            # the singers
python3 drums-piano.py     # the piano (its drums are not used)
python3 mix.py             # mix-guitar.wav, mix-sing.wav, mix-piano.wav
python3 stems.py ../src/audio ../content/stems.json   # the parts for the mixer
node pedals.mjs ../src/audio/pedals   # the pedals you can hear: Emilyguitar through each real pedal
```

It needs numpy, scipy, soundfile, praat-parselmouth, pocketsphinx, sherpa-onnx, playwright and ffmpeg. The films are Stagehand itself playing `song.json`, recorded without sound and then joined with the mixes. Easiest is to ask Claude.

Use only music that is free for anyone to use. Never a commercial song.
