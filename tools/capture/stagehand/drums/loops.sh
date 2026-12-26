#!/bin/sh
# loops.sh SONGS WORK : the two silent front-page loops, only the drum highway with the whole kit, from "Code Monkey".
here=$(cd "$(dirname "$0")" && pwd); S=$1 WORK=$2
mkdir -p $WORK/joco; cp $S/joco.psarc $WORK/joco/
export SH_ONLY_FOLDER=$WORK/joco SECS=200 TITLE='Code Monkey' PART=$S/joco/drums.json BARE=1 DO=film START=${START:-56} FRAMES=0,255
for v in "drums-w 1280 800 1.25 2500000" "drums 720 880 1.5 2000000"; do
  set -- $v; mkdir -p $WORK/l-$1
  OUT=$WORK/l-$1 W=$2 H=$3 DSF=$4 $here/run.sh highway.cjs 2>&1 | grep --line-buffered "^frames\|rror\|^BROKEN"
  [ $(ls $WORK/l-$1 | wc -l) -eq 255 ] && python3 $here/loop.py $WORK/l-$1 $1 $5 && rm -rf $WORK/l-$1
done
