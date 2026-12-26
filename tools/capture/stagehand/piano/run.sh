#!/bin/sh
# Runs pc.cjs in Stagehand's test page with a real song. STAGEHAND=clone SONG=/path/song.psarc WAV=/path/decoded.wav
# MODEL=/path/rmvpe.onnx PARTS_DIR=/somewhere/outside/the/repo [VOC=/path/vocals.wav] [DO=parts|test|film ...]
set -e
here=$(cd "$(dirname "$0")" && pwd); S=${STAGEHAND:?set STAGEHAND}; : "${SONG:?}" "${WAV:?}" "${MODEL:?}" "${PARTS_DIR:?}"
python3 "$here/harness.py" "$S"
lib=$(mktemp -d); out=$(mktemp -d); cp "$SONG" "$lib/song.psarc"
secs=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$WAV" | cut -d. -f1)
cd "$S"; r=0; SH_NO_PICS=1 SH_ONLY_FOLDER="$lib" SONG_WAV="$WAV" VOC_WAV="$VOC" SINGER_MODEL="$MODEL" SH_AUDIO_SECS="$secs" SH_AUDIT="$here/pc.cjs" node test/e2e/film-harness-piano.js /bin/true "$out" || r=$?
rm -rf "$lib" "$out"; exit $r
