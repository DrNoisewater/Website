#!/bin/sh
# film.sh FRAMES_DIR RECORDING START SECONDS NAME POSTER_FRAME CROP : one film with sound (src/img/NAME.mp4), its poster
# (shots/NAME.jpg) and the small button picture (shots/way-NAME.jpg, CROP=w:h:x:y of a 1280x800 frame).
set -e
root=$(cd "$(dirname "$0")/../../../.." && pwd); f=$1 song=$2 start=$3 len=$4 name=$5; t=$(mktemp -d)
out=$(awk "BEGIN{print $len-0.9}")
# LATE: how many seconds the recording runs behind the notes in the song file (measured against its own guitar and bass)
ffmpeg -v error -y -ss $(awk "BEGIN{print $start+${LATE:-0}}") -t $len -i "$song" -af "loudnorm=I=-14.5:TP=-1.2:LRA=11,aresample=48000,afade=t=in:d=0.3,afade=t=out:st=$out:d=0.9,apad,atrim=0:$len" $t/a.wav
ffmpeg -v error -y -framerate 30 -i $f/f%04d.jpg -i $t/a.wav -vf scale=1200:750:flags=lanczos -c:v libx264 -preset slow -crf 20 -maxrate 1350k -bufsize 4000k -pix_fmt yuv420p -c:a aac -b:a 160k -ar 48000 -t $len -movflags +faststart $root/src/img/$name.mp4
p=$f/f$(printf %04d $6).jpg
ffmpeg -v error -y -i $p -q:v 2 $root/shots/$name.jpg
ffmpeg -v error -y -i $p -vf crop=$7,scale=480:300:flags=lanczos -q:v 3 $root/shots/way-$name.jpg
rm -rf $t; ls -l $root/src/img/$name.mp4
