#!/bin/bash
cmd="${@: -1}"
cmd="${cmd//\/media\/developer\/apps\/usr\/palm\/applications\/com.gathin.tvhome//home/claude/work/tvfake/cx}"
exec bash -c "$cmd"
