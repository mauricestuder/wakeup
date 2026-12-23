#!/usr/bin/env bash
# several pictures, two at a time: shots.sh out_folder "name|fight.html?..." ...   (W and H: size)
cd "$(dirname "$0")" || exit 1; O=$1; shift
printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'IFS="|" read -r n u <<< "$1"; node shot.cjs "$0/$n.png" "$u" '"${W:-1280} ${H:-720}" "$O" {}
