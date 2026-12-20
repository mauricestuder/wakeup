"""Museum props. Origin at the base centre, front faces -Y:
'bench', 'plant', 'dino' (T-rex skeleton on a plinth), 'column', 'rope_post', 'rope' (1 m, from x=0 to x=1),
'door_frame' (stone arch), 'door' (origin on the hinge at -X, rotate about Z to open),
'case_base', 'case_glass' (lift it off to open), 'necklace' (sits inside the case)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa

reset()

WOOD = mat('wood', '#b06a35', rough=0.7)
WOOD_D = mat('wood_dark', '#6b3f22', rough=0.7)
IRON = mat('iron', '#1f2126', rough=0.5, metal=0.5)
POT = mat('pot', '#d9cbb4', rough=0.8)
SOIL = mat('soil', '#3b2a1d', rough=1.0)
LEAF = mat('leaf', '#3fa344', rough=0.6)
LEAF2 = mat('leaf_light', '#6cc24a', rough=0.6)
BONE = mat('bone', '#c9a066', rough=0.6, metal=0.2)
MARBLE = mat('marble_dark', '#2a2b30', rough=0.3, metal=0.2)
CREAM = mat('cream', '#e8dcc6', rough=0.6)
GOLD = mat('gold', '#e2b13c', rough=0.25, metal=0.9)
RED = mat('rope_red', '#c4161c', rough=0.8)
STONE = mat('stone', '#cdb89a', rough=0.8)
GLASS = glass('case_glass', '#bfe3ff', 0.22)
GLOW = mat('case_light', '#fff1c4', rough=0.5, emit=2.0)
GEM = mat('emerald', '#1fd26b', rough=0.1, emit=0.6)

objs = []

# ---- bench (1.5 m)
b = []
for z, y in ((0.45, -0.12), (0.45, 0.0), (0.45, 0.12)):
    b.append(box('slat', (1.5, 0.11, 0.04), (0, y, z), WOOD, bevel=0.01))
for z in (0.62, 0.74):
    b.append(box('back', (1.5, 0.04, 0.1), (0, 0.2, z), WOOD, bevel=0.01))
for sx in (1, -1):
    x = 0.62 * sx
    b += [box('leg_f', (0.06, 0.06, 0.45), (x, -0.14, 0.225), IRON, bevel=0.01),
          box('leg_b', (0.06, 0.06, 0.8), (x, 0.2, 0.4), IRON, bevel=0.01),
          box('arm', (0.06, 0.42, 0.05), (x, 0.02, 0.62), IRON, bevel=0.015),
          box('arm_post', (0.05, 0.05, 0.18), (x, -0.16, 0.54), IRON)]
objs.append(set_origin(join('bench', b), (0, 0, 0)))

# ---- potted plant
p = [lathe('pot', [(0.0, 0.0), (0.16, 0.0), (0.22, 0.38), (0.24, 0.4), (0.0, 0.4)], material=POT),
     cyl('soil', 0.2, 0.02, (0, 0, 0.385), SOIL, verts=20)]
for i in range(9):
    a = i * math.tau / 9
    tilt = 0.55 + 0.25 * (i % 2)
    L = 0.42 + 0.08 * (i % 3)
    tip = (math.cos(a) * math.sin(tilt) * L, math.sin(a) * math.sin(tilt) * L, 0.4 + math.cos(tilt) * L)
    mid = tuple(t * 0.55 for t in tip[:2]) + (0.4 + (tip[2] - 0.4) * 0.75,)
    lf = sphere('leaf', 0.5, mid, LEAF if i % 2 else LEAF2, scale=(0.09, 0.09, 0.32))
    lf.rotation_euler = (0, tilt, a)
    bpy.ops.object.select_all(action='DESELECT')
    lf.select_set(True)
    bpy.context.view_layer.objects.active = lf
    bpy.ops.object.transform_apply(rotation=True)
    p.append(lf)
objs.append(set_origin(join('plant', p), (0, 0, 0)))

# ---- T-rex skeleton on a plinth (about 3 m long)
d = [box('plinth', (1.0, 3.2, 0.35), (0, 0, 0.175), MARBLE, bevel=0.04),
     box('plaque', (0.4, 0.02, 0.12), (0, -1.61, 0.2), GOLD, bevel=0.005)]
# spine: chain of vertebrae from tail tip (y=+1.6) to neck (y=-0.7)
spine = []
for i in range(22):
    t = i / 21
    y = 1.55 - t * 2.3
    z = 0.75 + 0.65 * math.sin(min(t * 1.25, 1) * math.pi / 2) + (0.25 * (t - 0.8) / 0.2 if t > 0.8 else 0)
    spine.append((0, y, z))
    d.append(sphere('vert', 0.045 + 0.04 * t, (0, y, z), BONE, scale=(1, 0.8, 1.1), segs=8, rings=6))
# ribs
for i in range(9, 16):
    x0, y, z = spine[i]
    for sx in (1, -1):
        d.append(limb('rib', (0.03 * sx, y, z), (0.2 * sx, y - 0.04, z - 0.3), 0.022, 0.015, BONE, segs=6))
        d.append(limb('rib2', (0.2 * sx, y - 0.04, z - 0.3), (0.06 * sx, y - 0.06, z - 0.5), 0.015, 0.012, BONE, segs=6))
# skull
nx, ny, nz = spine[-1]
d += [box('skull', (0.22, 0.48, 0.24), (0, ny - 0.28, nz + 0.05), BONE, bevel=0.06),
      box('jaw', (0.18, 0.4, 0.07), (0, ny - 0.3, nz - 0.11), BONE, bevel=0.03, rot=(math.radians(-12), 0, 0)),
      sphere('eye', 0.04, (0.1, ny - 0.2, nz + 0.1), MARBLE),
      sphere('eye', 0.04, (-0.1, ny - 0.2, nz + 0.1), MARBLE)]
for k in range(5):
    d.append(cyl('tooth', 0.015, 0.05, (0.08, ny - 0.45 + k * 0.07, nz - 0.08), CREAM, r2=0.0,
                 rot=(math.pi, 0, 0), verts=5))
    d.append(cyl('tooth', 0.015, 0.05, (-0.08, ny - 0.45 + k * 0.07, nz - 0.08), CREAM, r2=0.0,
                 rot=(math.pi, 0, 0), verts=5))
# legs and tiny arms
hx, hy, hz = spine[8]
for sx in (1, -1):
    knee = (0.2 * sx, hy - 0.35, 0.85)
    ankle = (0.18 * sx, hy + 0.05, 0.5)
    d += [sphere('hip', 0.1, (0.15 * sx, hy, hz - 0.05), BONE),
          limb('femur', (0.15 * sx, hy, hz - 0.05), knee, 0.085, 0.055, BONE, segs=8),
          limb('tibia', knee, ankle, 0.055, 0.04, BONE, segs=8),
          limb('foot', ankle, (0.2 * sx, hy - 0.2, 0.37), 0.035, 0.025, BONE, segs=8)]
    ax, ay, az = spine[17]
    d.append(limb('arm', (0.08 * sx, ay, az - 0.1), (0.14 * sx, ay - 0.15, az - 0.25), 0.02, 0.015, BONE, segs=6))
# support rods
for i in (6, 15):
    x0, y, z = spine[i]
    d.append(cyl('rod', 0.015, z - 0.35, (0, y, 0.35 + (z - 0.35) / 2), IRON, verts=6))
objs.append(set_origin(join('dino', d), (0, 0, 0)))

# ---- column (2.6 m)
c = [box('base', (0.62, 0.62, 0.14), (0, 0, 0.07), CREAM, bevel=0.02),
     lathe('shaft', [(0.0, 0.14), (0.26, 0.14), (0.24, 0.24), (0.21, 0.3), (0.19, 2.25), (0.22, 2.32),
                     (0.24, 2.38), (0.0, 2.38)], material=CREAM, steps=16),
     box('capital', (0.6, 0.6, 0.14), (0, 0, 2.45), CREAM, bevel=0.02)]
for i in range(12):  # flutes
    a = i * math.tau / 12
    c.append(box('flute', (0.03, 0.03, 1.85), (math.cos(a) * 0.19, math.sin(a) * 0.19, 1.27),
                 mat('cream_shadow', '#cbbd a5'.replace(' ', ''), 0.7)))
objs.append(set_origin(join('column', c), (0, 0, 0)))

# ---- rope barrier post + rope
rp = [cyl('foot', 0.14, 0.04, (0, 0, 0.02), GOLD, verts=16, bevel=0.01),
      cyl('pole', 0.025, 0.85, (0, 0, 0.45), GOLD, verts=10),
      sphere('ball', 0.05, (0, 0, 0.92), GOLD)]
objs.append(set_origin(join('rope_post', rp), (0, 0, 0)))
pts = [(t / 10, 0, 0.84 - 0.18 * math.sin(math.pi * t / 10)) for t in range(11)]
rope = join('rope', [limb('seg', pts[i], pts[i + 1], 0.018, 0.018, RED, segs=8) for i in range(10)])
objs.append(set_origin(rope, (0, 0, 0)))

# ---- door frame (stone arch) and wooden door. Opening 1.2 x 2.2
DW, DH = 1.2, 2.2
f = []
for sx in (1, -1):
    for k in range(4):
        f.append(box('block', (0.28, 0.35, 0.42), ((DW / 2 + 0.14) * sx, 0, 0.21 + k * 0.44), STONE, bevel=0.03))
for k in range(9):
    a = math.pi * k / 8
    r = DW / 2 + 0.14
    f.append(box('arch', (0.3, 0.35, 0.24), (math.cos(a) * r, 0, 1.76 + math.sin(a) * r * 0.75), STONE,
                 bevel=0.03, rot=(0, -a + math.pi / 2, 0)))
objs.append(set_origin(join('door_frame', f), (0, 0, 0)))
dr = [box('planks', (DW, 0.08, 1.76), (0, 0, 0.88), WOOD_D, bevel=0.015)]
for k in range(-2, 3):
    dr.append(box('plank_line', (0.012, 0.09, 1.7), (k * 0.24, 0, 0.88), mat('wood_line', '#4a2a16', 0.8)))
for z in (0.35, 1.45):
    dr.append(box('strap', (DW * 0.9, 0.1, 0.07), (-DW * 0.05, 0, z), IRON, bevel=0.01))
dr.append(torus('knocker', 0.07, 0.015, (0.3, -0.06, 0.95), GOLD, rot=(math.radians(90), 0, 0)))
door = join('door', dr)
set_origin(door, (-DW / 2, 0, 0))
objs.append(door)

# ---- display case: dark marble base with gold trim, glass hood with gold edges and a light
cb = [box('base', (0.9, 0.9, 0.9), (0, 0, 0.45), MARBLE, bevel=0.03),
      box('trim', (0.94, 0.94, 0.06), (0, 0, 0.87), GOLD, bevel=0.01),
      box('toe', (0.96, 0.96, 0.08), (0, 0, 0.04), MARBLE, bevel=0.02),
      box('label', (0.24, 0.015, 0.08), (0, -0.455, 0.65), GOLD, bevel=0.004),
      box('cushion', (0.5, 0.5, 0.05), (0, 0, 0.925), mat('velvet_blue', '#1d2d5a', 0.9), bevel=0.02)]
objs.append(set_origin(join('case_base', cb), (0, 0, 0)))
cg = [box('glass', (0.84, 0.84, 0.7), (0, 0, 1.25), GLASS)]
for sx in (1, -1):
    for sy in (1, -1):
        cg.append(box('edge', (0.03, 0.03, 0.72), (0.42 * sx, 0.42 * sy, 1.25), GOLD))
for sx in (1, -1):
    cg.append(box('top_edge', (0.87, 0.03, 0.03), (0, 0.42 * sx, 1.6), GOLD))
    cg.append(box('top_edge', (0.03, 0.87, 0.03), (0.42 * sx, 0, 1.6), GOLD))
cg.append(box('lid', (0.84, 0.84, 0.03), (0, 0, 1.6), mat('lid_dark', '#2a2b30', 0.4)))
cg.append(cyl('spot', 0.05, 0.02, (0, 0, 1.58), GLOW, verts=12))
glass_obj = join('case_glass', cg)
objs.append(set_origin(glass_obj, (0, 0, 0)))
nk = [box('bust', (0.18, 0.14, 0.26), (0, 0, 1.08), MARBLE, bevel=0.06),
      torus('chain', 0.08, 0.008, (0, -0.02, 1.13), GOLD, rot=(math.radians(70), 0, 0)),
      sphere('pendant', 0.03, (0, -0.1, 1.07), GEM)]
neck = join('necklace', nk)
objs.append(set_origin(neck, (0, 0, 0.95)))

out = cli_preview()
if out and os.environ.get('ONLY'):
    keep = os.environ['ONLY'].split(',')
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.name not in keep:
            bpy.data.objects.remove(o)
    preview(out, views=('side', 'three_quarter'), size=400)
elif out:
    show = [o for o in objs if o.name not in ('case_glass', 'necklace', 'rope')]
    lineup(show, 0.3)
    base = bpy.data.objects['case_base']
    for o in (glass_obj, neck):
        o.location.x = base.location.x
    neck.location.z = 0.95
    rp2 = bpy.data.objects['rope_post'].copy()
    bpy.context.collection.objects.link(rp2)
    rp2.location.x += 1.0
    bpy.data.objects['rope'].location = bpy.data.objects['rope_post'].location
    preview(out, views=('front', 'three_quarter'), aspect=2.6, size=380)
else:
    export('props')
