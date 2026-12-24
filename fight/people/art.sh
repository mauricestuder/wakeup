#!/usr/bin/env bash
# draws art/crowd.webp and art/face_<name>.webp from the finished people (needs w1 to w4: build.sh w1 w2 w3 w4). ./art.sh outfits : only the portraits in other clothes
cd "$(dirname "$0")" || exit 1
T=$(mktemp -d); node ../test/art.cjs "$T" $1 && "${PY:-python3}" -c "
import glob, os, sys
from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.png'):
    Image.open(f).save('../art/' + os.path.basename(f)[:-4] + '.webp', quality=82, method=6, alpha_quality=90)" "$T"; rm -r "$T"
