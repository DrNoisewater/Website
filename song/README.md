# Songs and sounds

The demo songs on the site are two real ones, both shared under Creative Commons licenses: "Code Monkey" by Jonathan Coulton (CC BY-NC 3.0) and "Discipline" by Nine Inch Nails (CC BY-NC-SA 3.0 US). Their credits are in `content/projects.json` and beside the films. Use no other commercial songs.

Everything else you can hear is a real recording, never a generated tone:

- `kit.py`: the drums you can play on the Drums page, one soft and one hard hit for each piece, from [Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums) (Karoryfer Samples, CC0). `SAMPLES=/path/to/samples python3 kit.py` writes `../src/audio/kit/`.
- `pedals.mjs`: the pedals you can hear, [Emilyguitar](https://github.com/sfzinstruments/karoryfer.emilyguitar) (CC0) through each of Stagehand's real pedals. `STAGEHAND=/path/to/Stagehand SAMPLES=/path/to/samples node pedals.mjs ../src/audio/pedals`
- `realstems.py`: splits "Discipline" with Stagehand's engine into the parts for the mixer and the kit's band (`../src/audio/stem-*.mp3`, `../content/stems.json`).

`song.py` and `song.json` are the old demo tune. Nobody hears or sees its name any more; the scripts in `tools/capture/` that made the silent guitar film and some of the older pictures still read them.
