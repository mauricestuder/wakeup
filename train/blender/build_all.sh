#!/usr/bin/env bash
# Rebuilds every model into train/models/*.glb.
# Needs the Blender Python module: pip install bpy==5.3.1  (Python 3.13)
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
"$PY" art.py
"$PY" trainset.py engine & "$PY" trainset.py wagons & "$PY" people.py & "$PY" damage.py & "$PY" places.py & "$PY" things.py & "$PY" railway.py & "$PY" decay.py & wait
"$PY" scenery.py hills & "$PY" scenery.py canyon & "$PY" scenery.py north & "$PY" scenery.py city & "$PY" scenery.py ash & wait
