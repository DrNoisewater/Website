#!/bin/sh
# Numbered jpg frames -> the stage film: last 0.6 s fades into the first frame, poster = first frame.
# sh loop.sh <frame folder> <out name without extension> [crf]
set -e
F="$1"; O="$2"; N=$(ls "$F"/[0-9]*.jpg | wc -l); D=$(awk "BEGIN{print $N/24}"); ST=$(awk "BEGIN{print $N/24-0.6}")
ffmpeg -loglevel error -y -framerate 24 -i "$F/%04d.jpg" -loop 1 -framerate 24 -i "$F/0000.jpg" -filter_complex \
  "[1]format=yuva420p,fade=t=in:st=$ST:d=0.58:alpha=1[e];[0][e]overlay=shortest=1:format=auto,scale=in_range=full:out_range=tv,format=yuv420p" \
  -t $D -c:v libx264 -preset slow -crf ${3:-22} -movflags +faststart -an "$O.mp4"
ffmpeg -loglevel error -y -i "$F/0000.jpg" -c:v libwebp -q:v 85 "$O.webp"
ls -l "$O.mp4" "$O.webp"; echo "$D s"
