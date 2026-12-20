#!/usr/bin/env bash
# Rebuilds every model into heist/models/*.glb.
# Needs the Blender Python module: pip install bpy==5.3.1 pillow  (Python 3.13)
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
for f in robber guard van security loot props; do
  "$PY" "$f.py"
done
