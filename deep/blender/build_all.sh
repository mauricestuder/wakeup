#!/usr/bin/env bash
# Rebuilds every model into deep/models/*.glb.
# Needs the Blender Python module: pip install bpy==5.3.1  (Python 3.13)
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
for f in sub base wreck plants rocks items sealife angler ores crew rooms; do
  "$PY" "$f.py"
done
