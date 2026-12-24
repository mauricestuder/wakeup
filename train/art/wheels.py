"""Mends the wheels in title.png, where the steam was drawn before: python3 art/wheels.py title-from-title.py.png
Under the train it becomes dark and tidy, and the parts of the wheels that were behind the steam are drawn new."""
import math, os, random, sys
import numpy as np
from PIL import Image
OUT = os.path.dirname(os.path.abspath(__file__)); a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).copy(); H, W = a.shape[:2]; rnd = random.Random(4)
# middle, half width, half height, first angle and last angle to draw (0 = right, 90 = down), dim, spokes
ENGINE = [(252, 175, 10, 14.5, 36, 182, 0, 10), (307.5, 175, 10.5, 16, 82, 172, 0, 10), (342.5, 183, 8.5, 10, 78, 170, 0, 8)]
TENDER = [(194, 181.5, 8, 9.5, 0, 360, 1, 8), (216, 181.5, 8.5, 10, 0, 360, 1, 8)]
KEEP = [(252, 175, 12, 16), (279, 175, 13.5, 18), (307.5, 175, 13, 18), (342.5, 183, 10.5, 12)]
inside = lambda x, y, w, k=0: ((x - w[0]) / (w[2] + k)) ** 2 + ((y - w[1]) / (w[3] + k)) ** 2 <= 1
turn = lambda x, y, w: math.degrees(math.atan2((y - w[1]) / w[3], (x - w[0]) / w[2])) % 360


def dark(x, y):
    k = max(0, y - 186) / 8; c = np.array((17, 14, 27)) * (1 - k) + np.array((34, 24, 40)) * k; a[y, x] = c + (6 if rnd.random() < .16 else 0)


for y in range(174, 194):
    for x in range(181, 342):
        if x < 230 or y >= 180 and not any(inside(x, y, w) for w in KEEP): dark(x, y)
for w in ENGINE + TENDER:
    cx, cy, rx, ry, a0, a1, dim, n = w
    for y in range(int(cy - ry) - 3, min(194, int(cy + ry) + 4)):
        for x in range(int(cx - rx) - 3, int(cx + rx) + 4):
            t = turn(x, y, w)
            if not a0 <= t <= a1 or not inside(x, y, w, 2) or (dim and y < 174): continue
            q = math.hypot((x - cx) / rx, (y - cy) / ry); lit = .5 + .5 * math.sin(math.radians(t + 60)) if dim else .55 + .45 * (x - cx + rx) / (2 * rx)
            if not dim and q < .34: continue                                            # the hub is still there
            rim = 1 - 2.1 / min(rx, ry) < q <= 1.0; s = abs((t * n / 360 + .25) % 1 - .5) * 2 * math.pi * q * (rx + ry) / 2 / n
            if rim: c = np.array((120, 30, 44) if dim else (206, 42, 50)) * (.62 + .38 * lit)
            elif q > 1: c = np.array((36, 28, 44))                                      # the dark tyre
            elif q < .26: c = np.array((132, 34, 46))
            elif s < .75: c = np.array((78, 22, 38) if dim else (134, 28, 44))
            else: c = np.array((20, 15, 28))
            a[y, x] = c
for x in range(181, 230): a[172 if x < 205 else 171, x] = (26, 20, 36) if x < 187 or 199 < x < 209 or x > 223 else a[172 if x < 205 else 171, x]
Image.fromarray(a).quantize(200, method=Image.Quantize.MAXCOVERAGE, kmeans=3, dither=0).save(f'{OUT}/title.png', optimize=True)
