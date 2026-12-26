#!/bin/sh
# run.sh AUDIT.cjs  (STAGEHAND=clone; the other settings as each script says).
# Uses its own copy of the capture harness (film-harness-drums.js), which also takes a folder of songs (SH_ONLY_FOLDER).
here=$(cd "$(dirname "$0")" && pwd); S=${STAGEHAND:?set STAGEHAND to the Stagehand clone}; HARNESS=$S/test/e2e/film-harness-drums.js
if [ ! -f "$HARNESS" ]; then
  [ -f "$S/test/e2e/film-harness.js" ] || python3 "$here/../../stage/stagehand-harness.py" "$S"
  sed 's/if (!process.env.SH_LISTS) s.songs = \[D.song\];/if (!process.env.SH_LISTS \&\& !process.env.SH_ONLY_FOLDER) s.songs = [D.song];/; s#u === '"'"'/song.wav'"'"' ? songWav#u === '"'"'/rmvpe.onnx'"'"' ? process.env.SINGER : &#' "$S/test/e2e/film-harness.js" > "$HARNESS"
fi
out=$(mktemp -d); cd "$S" && SH_NO_PICS=1 SH_AUDIO_SECS=${SECS:-31.4} SH_AUDIT="$here/$1" node test/e2e/film-harness-drums.js /bin/true "$out"; r=$?; rm -rf "$out"; exit $r
