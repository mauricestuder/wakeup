#!/bin/sh
# Needs python3 with numpy and Pillow, and mingw-w64. Usage: ./build.sh [output.exe] [extra gcc flags]
set -e
cd "$(dirname "$0")"
out=${1:-../ChubbyCat.exe}; [ $# -gt 0 ] && shift
res=$(mktemp --suffix=.o)
python3 art.py
x86_64-w64-mingw32-windres cat.rc "$res"
x86_64-w64-mingw32-gcc -Os -s -Wall -Wextra -municode -mwindows "$@" -o "$out" cat.c "$res" -lgdi32 -ladvapi32
rm -f "$res"
