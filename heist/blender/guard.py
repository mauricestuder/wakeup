"""Museum guard: chubby, navy uniform, peaked cap with a gold badge, moustache, flashlight.
Designed to match the robber's chunky cartoon style.
Animations: idle (breathing + yawn), walk, look (looks left and right), run (chase), alert (jumps, "!")."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa

reset()

NAVY = mat('uniform', '#2c4478', rough=0.7)
NAVY_D = mat('uniform_dark', '#1f2f55', rough=0.7)
SHIRT = mat('shirt', '#9cc3ef', rough=0.7)
SKIN = mat('skin', '#e9b48b', rough=0.7)
NOSE = mat('nose', '#e09a78', rough=0.7)
HAIR = mat('moustache', '#5a3a22', rough=0.9)
BLACK = mat('shoes', '#141418', rough=0.4)
GOLD = mat('badge_gold', '#e2b13c', rough=0.3, metal=0.8)
BELT = mat('belt', '#18191d', rough=0.6)
EYE_W = mat('eye_white', '#ffffff', rough=0.4)
EYE_B = mat('eye_black', '#111111', rough=0.2)
TORCH = mat('torch', '#33363d', rough=0.4, metal=0.6)
LIGHT = mat('torch_light', '#fff6c8', rough=0.3, emit=4.0)
RADIO = mat('radio', '#2a2a2e', rough=0.5)

SH, EL, WR = (0.34, 0, 1.18), (0.41, 0, 0.95), (0.43, 0, 0.73)
HIP, KNEE, ANK = (0.14, 0, 0.72), (0.15, 0, 0.42), (0.15, 0, 0.18)
bones = [
    ('hips', (0, 0, 0.76), (0, 0, 0.9), None),
    ('spine', (0, 0, 0.9), (0, 0, 1.26), 'hips'),
    ('head', (0, 0, 1.27), (0, 0, 1.62), 'spine'),
]
for s, sx in (('L', 1), ('R', -1)):
    m = lambda p: (p[0] * sx, p[1], p[2])
    bones += [
        (f'upperarm.{s}', m(SH), m(EL), 'spine'),
        (f'forearm.{s}', m(EL), m(WR), f'upperarm.{s}'),
        (f'thigh.{s}', m(HIP), m(KNEE), 'hips'),
        (f'shin.{s}', m(KNEE), m(ANK), f'thigh.{s}'),
    ]
arm = make_armature('guard_rig', bones)

parts = []
P = lambda o, b: parts.append((o, b))

# ---- head: round face, big nose, moustache, peaked cap
P(sphere('face', 0.2, (0, 0, 1.44), SKIN, scale=(1, 0.95, 1.0)), 'head')
P(sphere('nose', 0.055, (0, -0.2, 1.42), NOSE), 'head')
P(sphere('stache', 0.06, (0.05, -0.18, 1.37), HAIR, scale=(1.4, 0.6, 0.6)), 'head')
P(sphere('stache', 0.06, (-0.05, -0.18, 1.37), HAIR, scale=(1.4, 0.6, 0.6)), 'head')
for sx in (1, -1):
    P(sphere('eye', 0.035, (0.075 * sx, -0.175, 1.49), EYE_W, scale=(1, 0.6, 1.2)), 'head')
    P(sphere('pupil', 0.018, (0.075 * sx, -0.198, 1.485), EYE_B), 'head')
    P(sphere('ear', 0.045, (0.2 * sx, 0, 1.44), SKIN, scale=(0.5, 1, 1.2)), 'head')
    P(box('brow', (0.07, 0.02, 0.018), (0.078 * sx, -0.18, 1.54), HAIR, bevel=0.006), 'head')
P(cyl('cap', 0.205, 0.12, (0, 0.01, 1.6), NAVY, verts=20, r2=0.225, bevel=0.02), 'head')
P(cyl('cap_band', 0.208, 0.04, (0, 0.01, 1.555), NAVY_D, verts=20), 'head')
P(box('peak', (0.3, 0.16, 0.025), (0, -0.2, 1.545), BELT, bevel=0.03, rot=(math.radians(-10), 0, 0)), 'head')
P(cyl('cap_badge', 0.04, 0.015, (0, -0.205, 1.6), GOLD, rot=(math.radians(90), 0, 0), verts=6), 'head')

# ---- torso: big round belly
P(sphere('belly', 0.32, (0, -0.03, 1.0), NAVY, scale=(1, 0.95, 1.0)), 'spine')
P(sphere('chest', 0.27, (0, 0.0, 1.14), NAVY, scale=(1.05, 0.9, 0.8)), 'spine')
P(box('shirt_v', (0.12, 0.02, 0.14), (0, -0.235, 1.2), SHIRT, bevel=0.01, rot=(math.radians(-20), 0, 0)), 'spine')
P(box('tie', (0.05, 0.02, 0.2), (0, -0.27, 1.1), NAVY_D, bevel=0.01, rot=(math.radians(-15), 0, 0)), 'spine')
for z in (1.04, 0.94):
    P(sphere('button', 0.018, (0, -0.33, z), GOLD), 'spine')
P(cyl('chest_badge', 0.045, 0.015, (0.15, -0.255, 1.16), GOLD, rot=(math.radians(70), 0, 0), verts=5), 'spine')
for sx in (1, -1):
    P(sphere('shoulder', 0.1, (0.3 * sx, 0, 1.18), NAVY), 'spine')
    P(box('epaulette', (0.14, 0.12, 0.025), (0.29 * sx, 0, 1.275), GOLD, bevel=0.01), 'spine')

# ---- hips
P(box('pelvis', (0.5, 0.38, 0.2), (0, 0, 0.74), NAVY_D, bevel=0.08), 'hips')
P(box('belt', (0.56, 0.44, 0.07), (0, -0.01, 0.83), BELT, bevel=0.03), 'hips')
P(box('buckle', (0.08, 0.02, 0.05), (0, -0.235, 0.83), GOLD, bevel=0.008), 'hips')
P(box('radio', (0.07, 0.06, 0.14), (-0.26, -0.08, 0.84), RADIO, bevel=0.015), 'hips')
P(cyl('antenna', 0.008, 0.1, (-0.27, -0.08, 0.95), RADIO, verts=6), 'hips')

for s, sx in (('L', 1), ('R', -1)):
    m = lambda p: (p[0] * sx, p[1], p[2])
    P(limb('upper', m(SH), m(EL), 0.085, 0.08, NAVY), f'upperarm.{s}')
    P(limb('fore', m(EL), m(WR), 0.08, 0.07, NAVY), f'forearm.{s}')
    P(torus('cuff', 0.065, 0.018, m((0.43, 0, 0.74)), NAVY_D), f'forearm.{s}')
    P(sphere('hand', 0.07, m((0.435, -0.01, 0.67)), SKIN, scale=(0.85, 1, 1.1)), f'forearm.{s}')
    P(limb('thigh', m(HIP), m(KNEE), 0.12, 0.105, NAVY_D), f'thigh.{s}')
    P(limb('shin', m(KNEE), m(ANK), 0.1, 0.09, NAVY_D), f'shin.{s}')
    P(box('shoe', (0.18, 0.3, 0.13), m((0.15, -0.05, 0.09)), BLACK, bevel=0.06, segs=3), f'shin.{s}')
    P(box('sole', (0.19, 0.31, 0.04), m((0.15, -0.05, 0.02)), mat('sole_dark', '#3a2a1e', 0.7), bevel=0.015), f'shin.{s}')

# flashlight in the right hand, pointing forward
P(cyl('torch', 0.03, 0.26, (-0.435, -0.02, 0.6), TORCH, verts=10), 'forearm.R')
P(cyl('torch_head', 0.05, 0.08, (-0.435, -0.02, 0.45), TORCH, r2=0.035, rot=(math.pi, 0, 0), verts=12), 'forearm.R')
P(cyl('torch_lens', 0.046, 0.01, (-0.435, -0.02, 0.405), LIGHT, verts=12), 'forearm.R')

body = bind_rigid(parts, arm, 'guard')

# right arm holds the torch forward; left arm swings
torch_arm = {'upperarm.R': (-35, 0, -4), 'forearm.R': (-45, 0, 0)}
rest = {'upperarm.L': (0, 0, 8), 'forearm.L': (-12, 0, 0), **torch_arm}


def with_torch(keys):
    out = []
    for f, pose in keys:
        p = dict(pose)
        p['upperarm.R'] = (torch_arm['upperarm.R'][0] + (pose.get('upperarm.R', (0, 0, 0))[0] * 0.2), 0, -4)
        p['forearm.R'] = torch_arm['forearm.R']
        out.append((f, p))
    return out


pose_action(arm, 'idle', [
    (1, {**rest, 'spine': (0, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
    (30, {**rest, 'spine': (-4, 0, 0), 'head': (-6, 0, 0), 'hips': {'loc': (0, 0.01, 0)}}),
    (50, {**rest, 'spine': (-8, 0, 0), 'head': (-25, 0, 0), 'upperarm.L': (-150, 0, 20),
          'forearm.L': (-40, 0, 0), 'hips': {'loc': (0, 0.015, 0)}}),  # big yawn
    (70, {**rest, 'spine': (-8, 0, 0), 'head': (-25, 0, 0), 'upperarm.L': (-150, 0, 20),
          'forearm.L': (-40, 0, 0), 'hips': {'loc': (0, 0.015, 0)}}),
    (90, {**rest, 'spine': (0, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
    (120, {**rest, 'spine': (0, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
])
pose_action(arm, 'walk', with_torch(walkcycle(28, th=22, kn=40, ar=18, el=-10, bob=0.025, twist=7)))
pose_action(arm, 'run', with_torch(walkcycle(16, th=40, kn=75, ar=45, el=-30, lean=10, bob=0.05,
                                             base_el=-70, twist=10)))
pose_action(arm, 'look', [
    (1, {**rest, 'head': (0, 0, 0), 'spine': (0, 0, 0)}),
    (12, {**rest, 'head': (0, 55, 0), 'spine': (0, 15, 0)}),
    (28, {**rest, 'head': (0, 55, 0), 'spine': (0, 15, 0)}),
    (40, {**rest, 'head': (0, -55, 0), 'spine': (0, -15, 0)}),
    (56, {**rest, 'head': (0, -55, 0), 'spine': (0, -15, 0)}),
    (68, {**rest, 'head': (0, 0, 0), 'spine': (0, 0, 0)}),
])
pose_action(arm, 'alert', [
    (1, {**rest, 'hips': {'loc': (0, 0, 0)}, 'spine': (0, 0, 0), 'head': (0, 0, 0),
         'thigh.L': (0, 0, 0), 'thigh.R': (0, 0, 0), 'shin.L': (0, 0, 0), 'shin.R': (0, 0, 0)}),
    (4, {**rest, 'hips': {'loc': (0, -0.06, 0)}, 'spine': (10, 0, 0), 'head': (0, 0, 0),
         'thigh.L': (-25, 0, 0), 'thigh.R': (-25, 0, 0), 'shin.L': (45, 0, 0), 'shin.R': (45, 0, 0)}),
    (9, {'upperarm.L': (-20, 0, 70), 'forearm.L': (0, 0, 0), 'upperarm.R': (-60, 0, -40), 'forearm.R': (-20, 0, 0),
         'hips': {'loc': (0, 0.22, 0)}, 'spine': (-12, 0, 0), 'head': (-15, 0, 0),
         'thigh.L': (-10, 0, 0), 'thigh.R': (10, 0, 0), 'shin.L': (30, 0, 0), 'shin.R': (40, 0, 0)}),
    (14, {**rest, 'hips': {'loc': (0, -0.04, 0)}, 'spine': (8, 0, 0), 'head': (5, 0, 0),
          'thigh.L': (-20, 0, 0), 'thigh.R': (-20, 0, 0), 'shin.L': (35, 0, 0), 'shin.R': (35, 0, 0)}),
    (20, {**rest, 'hips': {'loc': (0, 0, 0)}, 'spine': (0, 0, 0), 'head': (0, 0, 0),
          'thigh.L': (0, 0, 0), 'thigh.R': (0, 0, 0), 'shin.L': (0, 0, 0), 'shin.R': (0, 0, 0)}),
])

out = cli_preview()
if out:
    action = sys.argv[sys.argv.index('--action') + 1] if '--action' in sys.argv else 'walk'
    frame = int(sys.argv[sys.argv.index('--frame') + 1]) if '--frame' in sys.argv else 1
    views = ('front', 'side', 'three_quarter', 'back') if '--action' not in sys.argv else ('three_quarter', 'side')
    preview(out, views=views, action=action, frame=frame)
else:
    export('guard', animations=True)
