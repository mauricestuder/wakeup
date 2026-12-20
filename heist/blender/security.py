"""Security gear: wall camera (mount + rotating head), laser posts, fuse box.
Objects: 'cam_mount' (origin on the wall plate, wall is at +Y), 'cam_head' (origin = pivot),
'laser_post' (red emitters; beams are drawn in the game), 'laser_post_blue',
'fuse_box' and 'fuse_lever' (origin on the hinge, rotate about X: up = on, down = off)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa

reset()

WHITE = mat('cam_white', '#e6e8ec', rough=0.35)
GREY = mat('cam_grey', '#8d939c', rough=0.4, metal=0.5)
DARK = mat('dark_metal', '#25272d', rough=0.45, metal=0.5)
LENS = mat('cam_lens', '#0c0f14', rough=0.05, metal=0.6)
RED = mat('red_glow', '#ff2020', rough=0.3, emit=4.0)
BLUEG = mat('blue_glow', '#2f8cff', rough=0.3, emit=3.0)
YEL = mat('hazard', '#f5c400', rough=0.5)
BOX = mat('fuse_grey', '#59606b', rough=0.5, metal=0.3)
GREEN = mat('green_glow', '#2fd36b', rough=0.3, emit=3.0)

objs = []

# ---- wall camera. Mount plate on the wall (+Y side), arm sticks out to -Y.
m = [box('plate', (0.16, 0.03, 0.24), (0, 0, 0), GREY, bevel=0.01),
     box('arm', (0.05, 0.22, 0.05), (0, -0.11, -0.02), GREY, bevel=0.01),
     cyl('knuckle', 0.04, 0.06, (0, -0.22, 0.02), GREY)]
mount = join('cam_mount', m)
set_origin(mount, (0, 0, 0))
objs.append(mount)
pivot = (0, -0.22, 0.06)
h = [box('body', (0.16, 0.36, 0.14), (0, -0.30, 0.1), WHITE, bevel=0.03, segs=3),
     box('hood', (0.19, 0.30, 0.03), (0, -0.33, 0.185), WHITE, bevel=0.01),
     cyl('lens_ring', 0.055, 0.04, (0, -0.48, 0.1), DARK, rot=(math.radians(90), 0, 0)),
     cyl('lens', 0.042, 0.02, (0, -0.5, 0.1), LENS, rot=(math.radians(90), 0, 0)),
     sphere('led', 0.012, (0.05, -0.49, 0.145), RED)]
head = join('cam_head', h)
set_origin(head, pivot)
objs.append(head)

# ---- laser posts
def post(name, glow, n_emit):
    p = [cyl('foot', 0.16, 0.12, (0, 0, 0.06), DARK, verts=8, bevel=0.02),
         box('stripe', (0.2, 0.02, 0.04), (0, -0.155, 0.08), YEL),
         cyl('pillar', 0.08, 1.1, (0, 0, 0.67), DARK, verts=12),
         cyl('cap', 0.11, 0.1, (0, 0, 1.25), DARK, verts=12, bevel=0.02)]
    for i in range(n_emit):
        z = 0.35 + i * 0.28
        p.append(cyl('ring', 0.1, 0.07, (0, 0, z), DARK, verts=12))
        p.append(cyl('glow', 0.104, 0.025, (0, 0, z), glow, verts=12))
        for sy in (1, -1):  # emitter nubs on both sides (beams run along Y)
            p.append(cyl('nub', 0.035, 0.06, (0, 0.1 * sy, z), DARK, rot=(math.radians(90), 0, 0), verts=10))
            p.append(cyl('eye', 0.026, 0.02, (0, 0.13 * sy, z), glow, rot=(math.radians(90), 0, 0), verts=10))
    o = join(name, p)
    set_origin(o, (0, 0, 0))
    return o


objs.append(post('laser_post', RED, 4))
bp = post('laser_post_blue', BLUEG, 0)
glow_tube = cyl('tube', 0.095, 0.75, (0, 0, 0.67), BLUEG, verts=12)
objs.append(join('laser_post_blue', [bp, glow_tube]))

# ---- fuse box (wall at +Y)
f = [box('case', (0.5, 0.16, 0.7), (0, 0, 0.35), BOX, bevel=0.03),
     box('door_line', (0.44, 0.01, 0.64), (0, -0.082, 0.35), DARK),
     box('warn', (0.18, 0.012, 0.12), (0, -0.09, 0.56), YEL, bevel=0.005),
     sphere('lamp', 0.03, (0.17, -0.09, 0.6), GREEN),
     box('slot', (0.08, 0.02, 0.24), (0, -0.09, 0.3), DARK)]
for i in range(-2, 3):
    f.append(box('hazard', (0.06, 0.012, 0.05), (i * 0.09, -0.09, 0.07), YEL if i % 2 == 0 else DARK))
fb = join('fuse_box', f)
set_origin(fb, (0, 0, 0))
objs.append(fb)
lv = join('fuse_lever', [box('lever', (0.03, 0.03, 0.18), (0, -0.11, 0.38), GREY),
                         sphere('knob', 0.035, (0, -0.11, 0.47), mat('knob_red', '#e0302a', 0.4))])
set_origin(lv, (0, -0.11, 0.3))
objs.append(lv)

out = cli_preview()
if out:
    # spread out for the picture only
    for o, x in zip(objs, (0, 0, 0.7, 1.3, 2.0, 2.0)):
        o.location.x += x
    preview(out, views=('three_quarter', 'front'), aspect=2.0)
else:
    export('security')
