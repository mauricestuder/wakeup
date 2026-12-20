"""Getaway van: blue, white stripes and triangle logo, roof rack, back hatch that opens.
Objects for the game: 'van' (body), 'wheel_FL/FR/RL/RR' (spin about their X axis),
'hatch' (origin on the hinge; rotate about X to open)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa

reset()

BLUE = mat('van_blue', '#1f55d6', rough=0.3, metal=0.3)
WHITE = mat('van_white', '#f2f4f8', rough=0.4)
GLASS = mat('van_glass', '#141a24', rough=0.1, metal=0.5)
BLACK = mat('van_black', '#15161a', rough=0.6)
TYRE = mat('tyre', '#1b1b1e', rough=0.9)
RIM = mat('rim', '#2c2f36', rough=0.3, metal=0.7)
HEAD = mat('headlight', '#bfe6ff', rough=0.2, emit=3.0)
TAIL = mat('taillight', '#ff2a2a', rough=0.3, emit=2.5)
BAR = mat('rack', '#1d1f24', rough=0.5, metal=0.4)

W = 1.95          # body width
FRONT, BACK = -2.3, 2.3
ROOF = 1.95
parts = []

# body shell from a side profile (y, z), front is -y
prof = [(FRONT, 0.38), (BACK, 0.38), (BACK, 1.85), (BACK - 0.12, ROOF), (-0.85, ROOF),
        (-1.45, 1.22), (-2.2, 1.08), (FRONT, 0.92)]
body = profile_extrude('shell', prof, W, BLUE, bevel=0.09, segs=3)
parts.append(body)
# black lower skirt + bumpers
parts.append(box('skirt', (W + 0.02, 4.5, 0.22), (0, 0, 0.42), BLACK, bevel=0.06))
parts.append(box('bumper_f', (W + 0.04, 0.22, 0.32), (0, FRONT - 0.04, 0.55), BLACK, bevel=0.07))
parts.append(box('bumper_r', (W + 0.04, 0.2, 0.3), (0, BACK + 0.03, 0.55), BLACK, bevel=0.07))
parts.append(box('grille', (1.2, 0.04, 0.22), (0, FRONT - 0.005, 0.82), BLACK, bevel=0.02))
for sx in (1, -1):
    parts.append(box('headlight', (0.38, 0.06, 0.1), (0.68 * sx, FRONT + 0.03, 0.9), HEAD, bevel=0.02))
    parts.append(box('taillight', (0.14, 0.06, 0.5), (0.86 * sx, BACK + 0.01, 1.35), TAIL, bevel=0.02))

# windscreen (sloped) and side windows
import math as _m
slope = _m.atan2(ROOF - 1.22, 1.45 - 0.85)
parts.append(box('windscreen', (W - 0.2, 0.04, 0.8), (0, -1.15, 1.6), GLASS,
                 rot=(-(_m.pi / 2 - slope), 0, 0), bevel=0.02))
for sx in (1, -1):
    x = (W / 2 + 0.005) * sx
    parts.append(box('door_win', (0.03, 0.85, 0.5), (x, -0.5, 1.6), GLASS, bevel=0.01))
    parts.append(box('side_win', (0.03, 1.7, 0.45), (x, 1.1, 1.62), GLASS, bevel=0.01))
    # white diagonal stripes
    for i, y in enumerate((0.95, 1.45)):
        parts.append(box('stripe', (0.02, 0.22 + 0.1 * i, 1.2), (x * 1.005, y, 0.92), WHITE,
                         rot=(_m.radians(-28), 0, 0)))
    # triangle logo on the side door (points down)
    parts.append(cyl('logo', 0.24, 0.02, (x * 1.01, 0.05, 1.0), WHITE,
                     rot=(_m.radians(-90), 0, _m.radians(90)), verts=3))
    # mirrors
    parts.append(box('mirror', (0.12, 0.08, 0.14), ((W / 2 + 0.08) * sx, -1.3, 1.32), BLACK, bevel=0.02))
    # wheel arches
    for y in (-1.45, 1.5):
        parts.append(cyl('arch', 0.47, 0.06, (x * 1.01, y, 0.5), BLACK, rot=(0, _m.radians(90), 0), verts=20))

# roof rack
for sx in (1, -1):
    parts.append(box('rail', (0.05, 3.2, 0.05), (0.85 * sx, 0.6, ROOF + 0.14), BAR, bevel=0.01))
    for y in (-0.7, 0.6, 1.9):
        parts.append(box('foot', (0.06, 0.06, 0.14), (0.85 * sx, y, ROOF + 0.06), BAR))
for y in (-0.5, 0.3, 1.1, 1.9):
    parts.append(box('cross', (1.75, 0.05, 0.04), (0, y, ROOF + 0.15), BAR))

van = join('van', parts)
set_origin(van, (0, 0, 0))

# wheels (separate so the game can spin them)
wheels = []
for name, x, y in (('wheel_FL', 0.86, -1.45), ('wheel_FR', -0.86, -1.45),
                   ('wheel_RL', 0.86, 1.5), ('wheel_RR', -0.86, 1.5)):
    t = cyl('tyre', 0.4, 0.28, (x, y, 0.4), TYRE, rot=(0, _m.radians(90), 0), verts=20, bevel=0.06)
    r = cyl('rim', 0.24, 0.3, (x, y, 0.4), RIM, rot=(0, _m.radians(90), 0), verts=10)
    w = join(name, [t, r])
    set_origin(w, (x, y, 0.4))
    wheels.append(w)

# back hatch: rear window + frame, hinged at the roof
hp = [box('hatch_panel', (W - 0.1, 0.06, 1.0), (0, BACK + 0.02, 1.4), BLUE, bevel=0.03),
      box('hatch_glass', (W - 0.45, 0.04, 0.45), (0, BACK + 0.055, 1.6), GLASS, bevel=0.01)]
hatch = join('hatch', hp)
set_origin(hatch, (0, BACK, ROOF - 0.05))

out = cli_preview()
if out:
    preview(out, views=('front', 'three_quarter', 'side', 'back'))
else:
    export('van')
