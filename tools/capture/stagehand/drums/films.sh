#!/bin/sh
# films.sh SONGS WORK name... : shoot and finish films with sound, one after another.
#   SONGS has nin.psarc, joco.psarc, nin/ and joco/ (decoded sound and drums.json); WORK is a scratch folder. None of it goes in the repository.
here=$(cd "$(dirname "$0")" && pwd); S=$1 WORK=$2; shift 2
for n in "$@"; do
  case $n in discipline-*) k=nin T=Discipline A=$S/nin/217921452.wav START=47.2 LEN=31.5 SECS=268;; monkey-*) k=joco T='Code Monkey' A=$S/joco/1425688775.wav START=44.4 LEN=26 SECS=200;; esac
  # LATE: see film.sh. P: the frame for the poster, with something to see on it
  LATE=0 P=$(awk "BEGIN{printf \"%d\", $LEN*20}"); case $n in discipline-guitar|discipline-bass) LATE=.045;; monkey-sing) P=150;; esac
  mkdir -p $WORK/$k $WORK/f-$n; cp $S/$k.psarc $WORK/$k/
  N=$(awk "BEGIN{printf \"%d\", $LEN*30+.5}")
  export SH_ONLY_FOLDER=$WORK/$k SECS TITLE="$T" START FRAMES=0,$N OUT=$WORK/f-$n
  case $n in
    *-drums) script=highway.cjs C=832:520:224:268; export PART=$S/$k/drums.json;;
    *-guitar) script=neck.cjs C=960:600:160:200; export PARTN=lead MODE=guitar; unset STEM;;
    *-bass) script=neck.cjs C=960:600:160:200; export PARTN=bass MODE=guitar; unset STEM;;
    *-sing) script=neck.cjs C=1040:650:120:80; export PARTN=lead MODE=sing STEM=${VOCALS:?the vocals of the whole song, split from the recording}; : "${TRACK:?the tune, read off VOCALS by singer.mjs}"; export TRACK;;
  esac
  # first the whole stretch with no pictures, in a small window: it must hold before a long film starts
  W=400 H=250 DO=dry $here/run.sh $script 2>&1 | grep --line-buffered "^DRY\|^BROKEN\|rror" > $WORK/dry-$n.log; cat $WORK/dry-$n.log
  grep -q "^DRY OK" $WORK/dry-$n.log || { echo "$n: dry run failed"; continue; }
  W= H= DO=film $here/run.sh $script 2>&1 | grep --line-buffered "^f \|^frames\|^walked\|rror\|^{\|^BROKEN"
  got=$(ls $WORK/f-$n | wc -l); [ $got -eq $N ] || { echo "$n: $got of $N frames"; continue; }
  LATE=$LATE $here/film.sh $WORK/f-$n $A $START $LEN $n $P $C && echo "done $n"
done
