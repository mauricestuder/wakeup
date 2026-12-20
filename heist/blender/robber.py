"""The robber (hero): black hoodie, goggles, face mask, blue triangle badge.
Kept deliberately simple (no harness, pouches or pads).
Animations: idle, walk, sneak, run, grab."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa

reset()

BLACK = mat('jacket', '#262832', rough=0.7)
PANTS = mat('pants', '#2b2d36', rough=0.8)
HOOD = mat('hood', '#1f2028', rough=0.75)
MASK = mat('mask', '#0e0e11', rough=0.9)
SKIN = mat('skin', '#8a5a3c', rough=0.7)
RIM = mat('goggle_rim', '#e9ebef', rough=0.35)
LENS = mat('goggle_lens', '#0d141c', rough=0.1, metal=0.4)
BLUE = mat('badge', '#1f8fff', rough=0.4, emit=1.5)
GOLD = mat('buckle', '#d4a640', rough=0.3, metal=0.8)
GLOVE = mat('glove', '#121317', rough=0.6)
SOLE = mat('sole', '#f1f1f1', rough=0.6)
SHOE = mat('shoe', '#1a1b21', rough=0.5)

# ---- skeleton (character faces -Y, its left is +X)
SH, EL, WR = (0.30, 0, 1.20), (0.36, 0, 0.96), (0.38, 0, 0.73)
HIP, KNEE, ANK = (0.12, 0, 0.80), (0.13, 0, 0.47), (0.13, 0, 0.2)
bones = [
    ('hips', (0, 0, 0.84), (0, 0, 0.95), None),
    ('spine', (0, 0, 0.95), (0, 0, 1.26), 'hips'),
    ('head', (0, 0, 1.27), (0, 0, 1.6), 'spine'),
]
for s, sx in (('L', 1), ('R', -1)):
    m = lambda p: (p[0] * sx, p[1], p[2])
    bones += [
        (f'upperarm.{s}', m(SH), m(EL), 'spine'),
        (f'forearm.{s}', m(EL), m(WR), f'upperarm.{s}'),
        (f'thigh.{s}', m(HIP), m(KNEE), 'hips'),
        (f'shin.{s}', m(KNEE), m(ANK), f'thigh.{s}'),
    ]
arm = make_armature('robber_rig', bones)

parts = []
P = lambda o, b: parts.append((o, b))

# ---- head
P(sphere('hood', 0.235, (0, 0.015, 1.47), HOOD, scale=(1, 1.03, 1.06)), 'head')
P(sphere('hood_tip', 0.12, (0, 0.06, 1.66), HOOD, scale=(1, 1.2, 0.8)), 'head')
P(torus('hood_rim', 0.15, 0.045, (0, -0.185, 1.45), HOOD, rot=(math.radians(84), 0, 0)), 'head')
P(sphere('face', 0.15, (0, -0.09, 1.46), SKIN, scale=(1, 0.9, 1)), 'head')
P(sphere('mask', 0.158, (0, -0.1, 1.36), MASK, scale=(1, 0.95, 0.56)), 'head')
for sx in (1, -1):
    P(sphere('rim', 0.072, (0.072 * sx, -0.215, 1.475), RIM, scale=(1.2, 0.45, 0.88)), 'head')
    P(sphere('lens', 0.058, (0.072 * sx, -0.24, 1.475), LENS, scale=(1.2, 0.35, 0.85)), 'head')
P(box('bridge', (0.04, 0.03, 0.025), (0, -0.235, 1.48), RIM), 'head')

# ---- torso
P(box('jacket', (0.54, 0.34, 0.42), (0, 0, 1.06), BLACK, bevel=0.1, segs=3), 'spine')
P(torus('collar', 0.15, 0.065, (0, 0.0, 1.27), HOOD), 'spine')
P(box('zip', (0.012, 0.01, 0.34), (0, -0.172, 1.06), RIM), 'spine')
for sx in (1, -1):
    P(sphere('shoulder', 0.105, (0.27 * sx, 0, 1.19), BLACK), 'spine')
# blue triangle badge on the left shoulder (front)
tri = cyl('badge', 0.065, 0.014, (0.2, -0.168, 1.17), BLUE, rot=(math.radians(90), math.radians(180), 0), verts=3)
P(tri, 'spine')

# ---- hips
P(box('pelvis', (0.46, 0.31, 0.18), (0, 0, 0.82), PANTS, bevel=0.06), 'hips')
P(box('belt', (0.49, 0.33, 0.06), (0, 0, 0.885), MASK, bevel=0.02), 'hips')
P(box('buckle', (0.08, 0.02, 0.05), (0, -0.168, 0.885), GOLD, bevel=0.008), 'hips')

for s, sx in (('L', 1), ('R', -1)):
    m = lambda p: (p[0] * sx, p[1], p[2])
    # arms
    P(limb('upper', m(SH), m(EL), 0.09, 0.085, BLACK), f'upperarm.{s}')
    P(limb('fore', m(EL), m(WR), 0.085, 0.075, BLACK), f'forearm.{s}')
    P(torus('cuff', 0.068, 0.022, m((0.38, 0, 0.74)), BLACK), f'forearm.{s}')
    P(sphere('glove', 0.075, m((0.385, -0.01, 0.66)), GLOVE, scale=(0.85, 1, 1.15)), f'forearm.{s}')
    P(sphere('thumb', 0.03, m((0.36, -0.06, 0.68)), GLOVE), f'forearm.{s}')
    # legs
    P(limb('thigh', m(HIP), m(KNEE), 0.125, 0.11, PANTS), f'thigh.{s}')
    P(limb('shin', m(KNEE), m(ANK), 0.105, 0.09, PANTS), f'shin.{s}')
    # sneaker
    P(box('shoe', (0.19, 0.33, 0.15), m((0.13, -0.05, 0.11)), SHOE, bevel=0.055, segs=3), f'shin.{s}')
    P(box('sole', (0.205, 0.35, 0.06), m((0.13, -0.05, 0.03)), SOLE, bevel=0.025), f'shin.{s}')
    P(box('toe', (0.18, 0.09, 0.07), m((0.13, -0.19, 0.08)), SOLE, bevel=0.03), f'shin.{s}')
    P(box('stripe', (0.2, 0.07, 0.03), m((0.13, -0.01, 0.12)), BLUE, bevel=0.01), f'shin.{s}')

body = bind_rigid(parts, arm, 'robber')

# ---- animations (deg; thigh/upperarm rx<0 swings forward, shin rx>0 bends knee,
#      forearm rx<0 bends elbow forward, spine rx>0 leans forward)
def walkcycle(n, th, kn, ar, el, lean=0.0, bob=0.02, base_th=0.0, base_kn=0.0, crouch=0.0,
              base_ar=0.0, base_el=-10.0, twist=5.0):
    q = n // 4
    def pose(sideA, sideB, phase):
        # phase 0 = A front contact, 1 = passing (B swings)
        if phase == 0:
            d = {f'thigh.{sideA}': (base_th - th, 0, 0), f'shin.{sideA}': (base_kn + kn * 0.1, 0, 0),
                 f'thigh.{sideB}': (base_th + th * 0.8, 0, 0), f'shin.{sideB}': (base_kn + kn * 0.4, 0, 0),
                 f'upperarm.{sideA}': (base_ar + ar, 0, 0), f'upperarm.{sideB}': (base_ar - ar, 0, 0),
                 f'forearm.{sideA}': (base_el, 0, 0), f'forearm.{sideB}': (base_el + el, 0, 0),
                 'hips': {'rot': (0, 0, twist if sideA == 'L' else -twist), 'loc': (0, -crouch - bob, 0)},
                 'spine': (lean, 0, -twist if sideA == 'L' else twist), 'head': (-lean * 0.6, 0, 0)}
        else:
            d = {f'thigh.{sideA}': (base_th + th * 0.2, 0, 0), f'shin.{sideA}': (base_kn + kn * 0.15, 0, 0),
                 f'thigh.{sideB}': (base_th - th * 0.5, 0, 0), f'shin.{sideB}': (base_kn + kn, 0, 0),
                 f'upperarm.{sideA}': (base_ar, 0, 0), f'upperarm.{sideB}': (base_ar, 0, 0),
                 f'forearm.{sideA}': (base_el + el * 0.5, 0, 0), f'forearm.{sideB}': (base_el + el * 0.5, 0, 0),
                 'hips': {'rot': (0, 0, 0), 'loc': (0, -crouch + bob, 0)},
                 'spine': (lean, 0, 0), 'head': (-lean * 0.6, 0, 0)}
        return d
    k = [(1, pose('L', 'R', 0)), (1 + q, pose('L', 'R', 1)), (1 + 2 * q, pose('R', 'L', 0)),
         (1 + 3 * q, pose('R', 'L', 1)), (1 + n, pose('L', 'R', 0))]
    return k


arm_rest = {'upperarm.L': (0, 0, 6), 'upperarm.R': (0, 0, -6), 'forearm.L': (-12, 0, 0), 'forearm.R': (-12, 0, 0)}

pose_action(arm, 'idle', [
    (1, {**arm_rest, 'spine': (2, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
    (25, {**arm_rest, 'spine': (5, 0, 0), 'head': (-3, 0, 8), 'hips': {'loc': (0, -0.008, 0)},
          'upperarm.L': (0, 0, 9), 'upperarm.R': (0, 0, -9)}),
    (49, {**arm_rest, 'spine': (2, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
])
pose_action(arm, 'walk', walkcycle(24, th=28, kn=50, ar=24, el=-18))
pose_action(arm, 'run', walkcycle(16, th=45, kn=85, ar=50, el=-30, lean=14, bob=0.04,
                                  base_el=-75, twist=8))
pose_action(arm, 'sneak', walkcycle(28, th=20, kn=35, ar=10, el=-10, lean=28, bob=0.01,
                                    base_th=-38, base_kn=62, crouch=0.13, base_ar=-35,
                                    base_el=-65, twist=3))
pose_action(arm, 'grab', [
    (1, {**arm_rest, 'spine': (0, 0, 0)}),
    (6, {'upperarm.R': (-85, 0, 10), 'forearm.R': (-5, 0, 0), 'upperarm.L': (-20, 0, 6),
         'forearm.L': (-30, 0, 0), 'spine': (18, 0, -10)}),
    (9, {'upperarm.R': (-80, 0, 10), 'forearm.R': (-25, 0, 0), 'upperarm.L': (-20, 0, 6),
         'forearm.L': (-30, 0, 0), 'spine': (15, 0, -10)}),
    (16, {**arm_rest, 'spine': (0, 0, 0)}),
])

out = cli_preview()
if out:
    action = sys.argv[sys.argv.index('--action') + 1] if '--action' in sys.argv else 'idle'
    frame = int(sys.argv[sys.argv.index('--frame') + 1]) if '--frame' in sys.argv else 1
    preview(out, action=action, frame=frame)
else:
    export('robber', animations=True)
