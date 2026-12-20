"""Museum loot. One object each, origin at the base centre:
'painting' (hangs on a wall at +Y), 'diamond' (on its little stand), 'statue', 'vase', 'crown'."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa

reset()

GOLD = mat('gold', '#e2b13c', rough=0.25, metal=0.9)
GOLD2 = mat('gold_dark', '#b9862a', rough=0.35, metal=0.9)
DIAM = mat('diamond', '#3fa8ff', rough=0.05, metal=0.1, emit=0.6)
STAND = mat('stand', '#1e2026', rough=0.4, metal=0.3)
VEL = mat('velvet', '#a3121f', rough=0.9)
TERRA = mat('terracotta', '#c8742c', rough=0.7)
BLK = mat('vase_black', '#15120f', rough=0.6)
GEM_R = mat('ruby', '#ff2a4a', rough=0.1, emit=0.5)
GEM_B = mat('sapphire', '#2a6bff', rough=0.1, emit=0.5)
GEM_G = mat('emerald', '#1fd26b', rough=0.1, emit=0.5)
SKY1 = mat('sky_purple', '#5b3c8f', rough=0.8)
SKY2 = mat('sky_orange', '#f39a3c', rough=0.8)
HILL = mat('hill', '#3d2a4f', rough=0.8)
CASTLE = mat('castle', '#2a1d36', rough=0.8)
WATER = mat('water', '#4a7cc9', rough=0.5)
SUN = mat('sun', '#ffe08a', rough=0.5, emit=1.0)

objs = []

# ---- painting (1.2 x 0.85, front faces -Y, hung from its bottom centre)
W, H = 1.2, 0.85
p = [box('frame', (W + 0.16, 0.08, H + 0.16), (0, 0, H / 2 + 0.08), GOLD, bevel=0.03),
     box('frame_in', (W + 0.02, 0.1, H + 0.02), (0, 0.0, H / 2 + 0.08), GOLD2, bevel=0.01),
     box('sky_top', (W, 0.02, H * 0.5), (0, -0.05, 0.08 + H * 0.75), SKY1),
     box('sky_low', (W, 0.02, H * 0.5), (0, -0.05, 0.08 + H * 0.25), SKY2),
     sphere('sun', 0.09, (0.05, -0.055, 0.08 + H * 0.52), SUN, scale=(1, 0.15, 1)),
     box('hills', (W, 0.02, 0.18), (0, -0.065, 0.08 + 0.26), HILL),
     box('water', (W, 0.02, 0.14), (0, -0.07, 0.08 + 0.1), WATER)]
for x, h in ((-0.4, 0.42), (-0.3, 0.3), (-0.2, 0.36)):
    p.append(box('tower', (0.07, 0.02, h), (x, -0.075, 0.08 + 0.17 + h / 2), CASTLE))
    p.append(cyl('roof', 0.06, 0.1, (x, -0.075, 0.08 + 0.17 + h + 0.05), CASTLE, r2=0.0, verts=4))
for x in (-W / 2 - 0.08, W / 2 + 0.08):
    for z in (0, H + 0.16):
        p.append(sphere('ornament', 0.045, (x, -0.02, z), GOLD))
objs.append(set_origin(join('painting', p), (0, 0, 0)))

# ---- diamond on a stand
d = [cyl('stand', 0.17, 0.1, (0, 0, 0.05), STAND, verts=8, bevel=0.02),
     cyl('ring', 0.06, 0.02, (0, 0, 0.11), DIAM, verts=8),
     cyl('pavilion', 0.2, 0.22, (0, 0, 0.23), DIAM, r2=0.0, rot=(math.pi, 0, 0), verts=10),
     cyl('crown', 0.2, 0.09, (0, 0, 0.385), DIAM, r2=0.12, verts=10)]
dia = join('diamond', d)
for poly in dia.data.polygons:
    poly.use_smooth = False
objs.append(set_origin(dia, (0, 0, 0)))

# ---- golden statue (a lady in a robe, one arm raised)
s = [box('plinth', (0.32, 0.32, 0.08), (0, 0, 0.04), GOLD2, bevel=0.015),
     lathe('robe', [(0.0, 0.08), (0.15, 0.08), (0.13, 0.3), (0.1, 0.5), (0.085, 0.62), (0.0, 0.63)], material=GOLD),
     sphere('chest', 0.09, (0, 0, 0.64), GOLD, scale=(1, 0.8, 1.1)),
     sphere('head', 0.065, (0, -0.01, 0.8), GOLD),
     sphere('hair', 0.05, (0, 0.03, 0.85), GOLD2),
     limb('arm_up', (0.08, 0, 0.7), (0.17, -0.03, 0.88), 0.025, 0.02, GOLD),
     limb('arm_down', (-0.08, 0, 0.7), (-0.1, -0.05, 0.52), 0.025, 0.02, GOLD),
     torus('drape', 0.11, 0.02, (0, 0, 0.42), GOLD2, rot=(math.radians(15), 0, 0))]
objs.append(set_origin(join('statue', s), (0, 0, 0)))

# ---- vase (Greek style: terracotta with black bands)
v = [lathe('body', [(0.0, 0.0), (0.09, 0.0), (0.08, 0.04), (0.17, 0.2), (0.19, 0.3),
                    (0.15, 0.45), (0.08, 0.55), (0.075, 0.62), (0.12, 0.66), (0.0, 0.66)], material=TERRA),
     cyl('band_low', 0.175, 0.06, (0, 0, 0.18), BLK, r2=0.19, verts=20),
     cyl('band_mid', 0.192, 0.1, (0, 0, 0.32), BLK, r2=0.175, verts=20),
     cyl('neck_band', 0.085, 0.04, (0, 0, 0.58), BLK, verts=20),
     cyl('foot', 0.1, 0.03, (0, 0, 0.015), BLK, verts=20)]
for sx in (1, -1):
    v.append(torus('handle', 0.07, 0.015, (0.15 * sx, 0, 0.5), BLK, rot=(math.radians(90), 0, 0)))
objs.append(set_origin(join('vase', v), (0, 0, 0)))

# ---- crown
c = [cyl('band', 0.16, 0.08, (0, 0, 0.06), GOLD, verts=24),
     cyl('band_in', 0.14, 0.09, (0, 0, 0.06), GOLD2, verts=24),
     sphere('cap', 0.14, (0, 0, 0.1), VEL, scale=(1, 1, 0.75)),
     torus('rim', 0.165, 0.018, (0, 0, 0.02), GOLD)]
for i in range(8):
    a = i * math.tau / 8
    x, y = math.cos(a) * 0.16, math.sin(a) * 0.16
    c.append(cyl('spike', 0.035, 0.12, (x, y, 0.16), GOLD, r2=0.005, verts=6))
    c.append(sphere('pearl', 0.018, (x, y, 0.225), mat('pearl', '#fff4dc', 0.3)))
    c.append(sphere('gem', 0.02, (math.cos(a + 0.39) * 0.165, math.sin(a + 0.39) * 0.165, 0.06),
                    (GEM_R, GEM_B, GEM_G)[i % 3]))
c.append(sphere('orb', 0.03, (0, 0, 0.22), GOLD))
c.append(box('cross', (0.012, 0.012, 0.08), (0, 0, 0.27), GOLD))
c.append(box('cross_h', (0.05, 0.012, 0.012), (0, 0, 0.285), GOLD))
objs.append(set_origin(join('crown', c), (0, 0, 0)))

out = cli_preview()
if out:
    lineup(objs, 0.25)
    preview(out, views=('front', 'three_quarter'), aspect=2.5, size=380)
else:
    export('loot')
