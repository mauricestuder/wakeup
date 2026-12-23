#!/usr/bin/env bash
# pictures of people, side by side: people.sh out.png "nico,yara" [extra look.html options] [width height]
cd "$(dirname "$0")" && node shot.cjs "$1" "look.html?m=$2&$3" "${4:-1600}" "${5:-900}"
