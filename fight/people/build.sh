#!/usr/bin/env bash
# Rebuilds the people into fight/models/*.glb, all or only some: build.sh nico yara
# w1 to w4 only stand in the crowd: they are drawn into art/crowd.webp (test/art.cjs) and not shipped as models
# Needs: npm install --prefix fight/people --ignore-scripts ara3d-data@1.4.0   and   pip install numpy pillow
cd "$(dirname "$0")" || exit 1
PY=${PY:-python3} P=("$@")
[ ${#P[@]} = 0 ] && P=(nico yara bruno kenji dario lena otto jun zoe viktor mei mayor)
export PYTHONDONTWRITEBYTECODE=1
printf '%s\n' "${P[@]}" | xargs -P 4 -n 1 "$PY" build.py && "$PY" ../blender/slim.py $(printf '../models/%s.glb ' "${P[@]}")
