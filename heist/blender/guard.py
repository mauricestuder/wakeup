"""Bank guard (guard.glb) and police officer (police.glb), from one script.

    python guard.py            -> guard.glb
    python guard.py police     -> police.glb

Guard: grey-blue shirt, navy trousers, cap, duty belt with radio, flashlight in the right hand.
Animations: idle, walk, run, look, alert.
Police: dark uniform, yellow hi-vis vest, peaked hat with a chequered band.
Animations: idle, run, point (plus walk, look, alert)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa
from human import Body, J, mx, ARM_REST, walk_keys  # noqa

KIND = 'police' if 'police' in sys.argv[1:2] else 'guard'
reset()

SKIN = mat('skin', '#d7a07c' if KIND == 'guard' else '#8d5a3b', rough=0.55)
HAIR = mat('hair', '#3a2a1e' if KIND == 'guard' else '#161210', rough=0.9)
SHIRT = mat('shirt', '#8796a8' if KIND == 'guard' else '#1f2a3d', rough=0.75)
TROUSERS = mat('trousers', '#222a3a' if KIND == 'guard' else '#151b27', rough=0.8)
CAP = mat('cap', '#1d2433', rough=0.6)
BELT = mat('duty_belt', '#121214', rough=0.45)
SHOE = mat('shoe', '#0f0f10', rough=0.3)
SOLE = mat('sole', '#1b1b1b', rough=0.8)
METAL = mat('badge_metal', '#c9a64a', rough=0.3, metal=0.9)
TORCH = mat('torch_metal', '#2b2e33', rough=0.35, metal=0.7)
LENS = mat('torch_lens', '#fff3c4', rough=0.2, emit=3.0)
RADIO = mat('radio', '#1a1b1e', rough=0.5)
VEST = mat('hivis', '#d8e23a', rough=0.6)
REFLECT = mat('reflective', '#c8ccd0', rough=0.25, metal=0.5)
CHECK_W = mat('check_white', '#e8e8e8', rough=0.5)
CHECK_B = mat('check_blue', '#1d3a8a', rough=0.5)

b = Body(KIND)
A = b.add
b.head(SKIN, hair=HAIR, brows=HAIR)
b.torso(SHIRT, TROUSERS, chest_scale=1.03, belly=1.06 if KIND == 'guard' else 1.0)
b.arms(SHIRT, SKIN, upper_r=(0.055, 0.047), fore_r=(0.046, 0.035))
b.legs(TROUSERS, SHOE, SOLE, thigh_r=(0.088, 0.062), shin_r=(0.06, 0.044))
# duty belt, radio, badge, shoulder epaulettes
belt = A(cyl('belt', 0.172, 0.05, (0, 0.0, 1.02), BELT, verts=24), 'hips')
belt.data.transform(Matrix.Diagonal((1, 0.7, 1, 1)))
A(box('buckle', (0.05, 0.015, 0.035), (0, -0.115, 1.02), METAL, bevel=0.005), 'hips')
A(box('radio', (0.05, 0.035, 0.09), (-0.14, -0.06, 1.0), RADIO, bevel=0.01), 'hips')
A(cyl('antenna', 0.006, 0.08, (-0.15, -0.06, 1.08), RADIO, verts=6), 'hips')
A(box('holster', (0.045, 0.06, 0.1), (0.16, -0.02, 0.99), BELT, bevel=0.012), 'hips')
A(box('badge', (0.035, 0.008, 0.045), (0.075, -0.118, 1.38), METAL, bevel=0.006), 'chest')
for sx in (1, -1):
    A(box('epaulette', (0.09, 0.05, 0.012), mx((0.14, 0.0, 1.475), sx), CAP, bevel=0.005), 'chest')
    A(box('pocket', (0.07, 0.01, 0.06), mx((0.08, -0.117, 1.33), sx), SHIRT, bevel=0.006), 'chest')

if KIND == 'guard':
    A(cyl('cap_crown', 0.108, 0.07, (0, 0.012, 1.79), CAP, verts=24, r2=0.112, bevel=0.01), 'head')
    A(box('cap_peak', (0.17, 0.09, 0.012), (0, -0.115, 1.762), CAP, bevel=0.02, rot=(math.radians(-12), 0, 0)), 'head')
    A(box('cap_badge', (0.03, 0.008, 0.025), (0, -0.098, 1.8), METAL, bevel=0.004), 'head')
    # flashlight held in the right hand, pointing forward
    # along the hand (points down at rest, forward once the arm is raised)
    A(cyl('torch', 0.017, 0.2, (-0.25, -0.04, 0.83), TORCH, verts=12), 'hand.R')
    A(cyl('torch_head', 0.026, 0.05, (-0.25, -0.04, 0.71), TORCH, verts=14), 'hand.R')
    A(cyl('torch_lens', 0.022, 0.006, (-0.25, -0.04, 0.684), LENS, verts=14), 'hand.R')
else:
    # hi-vis vest over the chest and waist
    A(sphere('vest', 0.2, (0, 0.0, 1.35), VEST, scale=(1.0, 0.62, 0.72), segs=24, rings=14), 'chest')
    A(sphere('vest_low', 0.17, (0, 0.012, 1.18), VEST, scale=(0.95, 0.6, 0.6)), 'spine')
    for z, y, bone in ((1.3, 0.122, 'chest'), (1.17, 0.1, 'spine')):
        for sy in (-1, 1):
            A(box('stripe', (0.3, 0.008, 0.022), (0, y * sy, z), REFLECT, bevel=0.003), bone)
    A(box('vest_text', (0.12, 0.01, 0.03), (0, 0.13, 1.38), CHECK_B, bevel=0.004), 'chest')
    A(cyl('hat_crown', 0.112, 0.08, (0, 0.012, 1.8), CAP, verts=24, r2=0.12, bevel=0.012), 'head')
    A(cyl('hat_band', 0.113, 0.035, (0, 0.012, 1.775), CHECK_W, verts=24), 'head')
    for i in range(12):
        a = i / 12 * math.tau
        A(box('chk', (0.03, 0.006, 0.017), (math.sin(a) * 0.115, 0.012 - math.cos(a) * 0.115, 1.766 + (i % 2) * 0.017),
              CHECK_B, rot=(0, 0, -a)), 'head')
    A(box('hat_peak', (0.18, 0.09, 0.012), (0, -0.12, 1.757), BELT, bevel=0.02, rot=(math.radians(-14), 0, 0)), 'head')
    A(box('hat_badge', (0.035, 0.008, 0.035), (0, -0.103, 1.81), METAL, bevel=0.004), 'head')

body = b.finish()
arm = b.arm

R = ARM_REST
torch = {'upperarm.R': (-30, 0, -4), 'forearm.R': (-55, 0, 0), 'hand.R': (-5, 0, 0)} if KIND == 'guard' else {}
pose_action(arm, 'idle', [
    (1, {**R, **torch, 'spine': (0, 0, 0), 'chest': (0, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
    (36, {**R, **torch, 'spine': (-2, 0, 0), 'chest': (-3, 0, 0), 'head': (-4, 6, 0), 'hips': {'loc': (0, 0.004, 0)}}),
    (72, {**R, **torch, 'spine': (0, 0, 0), 'chest': (0, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
])
walk = walk_keys(30, th=24, kn=42, ar=16, el=-12, chest=-1)
if torch:
    for _, p in walk:
        p['upperarm.R'] = (-30 + p['upperarm.R'][0] * 0.2, 0, -4)
        p['forearm.R'] = (-55, 0, 0)
        p['hand.R'] = (-5, 0, 0)
pose_action(arm, 'walk', walk)
run = walk_keys(18, th=44, kn=88, ar=44, el=-22, lean=10, bob=0.04, base_el=-75, twist=8, foot=16, chest=3)
pose_action(arm, 'run', run)
look = {**R, **torch}
pose_action(arm, 'look', [
    (1, {**look, 'head': (0, 0, 0), 'chest': (0, 0, 0), 'spine': (0, 0, 0)}),
    (18, {**look, 'head': (4, 45, 0), 'chest': (0, 20, 0), 'spine': (0, 8, 0)}),
    (34, {**look, 'head': (4, 45, 0), 'chest': (0, 20, 0), 'spine': (0, 8, 0)}),
    (54, {**look, 'head': (4, -45, 0), 'chest': (0, -20, 0), 'spine': (0, -8, 0)}),
    (70, {**look, 'head': (4, -45, 0), 'chest': (0, -20, 0), 'spine': (0, -8, 0)}),
    (88, {**look, 'head': (0, 0, 0), 'chest': (0, 0, 0), 'spine': (0, 0, 0)}),
])
pose_action(arm, 'alert', [
    (1, {**R, **torch, 'spine': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
    (5, {'upperarm.L': (-30, 0, 40), 'forearm.L': (-60, 0, 0), 'upperarm.R': (-80, 0, -10), 'forearm.R': (-10, 0, 0),
         'spine': (-8, 0, 0), 'chest': (-6, 0, 0), 'head': (-10, 0, 0), 'thigh.L': (-15, 0, 0), 'shin.L': (25, 0, 0),
         'hips': {'loc': (0, 0.06, 0)}}),
    (12, {'upperarm.L': (-20, 0, 30), 'forearm.L': (-50, 0, 0), 'upperarm.R': (-85, 0, -8), 'forearm.R': (-5, 0, 0),
          'spine': (6, 0, 0), 'chest': (4, 0, 0), 'head': (0, 0, 0), 'thigh.L': (-30, 0, 0), 'shin.L': (40, 0, 0),
          'thigh.R': (10, 0, 0), 'shin.R': (15, 0, 0), 'hips': {'loc': (0, -0.05, 0)}}),
    (18, {**R, **torch, 'spine': (4, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
])
pose_action(arm, 'point', [
    (1, {**R, 'spine': (0, 0, 0)}),
    (6, {'upperarm.R': (-90, 0, -5), 'forearm.R': (0, 0, 0), 'upperarm.L': (-10, 0, 20), 'forearm.L': (-80, 0, 0),
         'spine': (4, -15, 0), 'chest': (0, -10, 0), 'head': (0, 10, 0)}),
    (30, {'upperarm.R': (-92, 0, -5), 'forearm.R': (0, 0, 0), 'upperarm.L': (-10, 0, 20), 'forearm.L': (-80, 0, 0),
          'spine': (4, -15, 0), 'chest': (0, -10, 0), 'head': (0, 10, 0)}),
    (36, {**R, 'spine': (0, 0, 0)}),
])

out = cli_preview()
if out:
    action = sys.argv[sys.argv.index('--action') + 1] if '--action' in sys.argv else 'idle'
    frame = int(sys.argv[sys.argv.index('--frame') + 1]) if '--frame' in sys.argv else 1
    preview(out, views=('front', 'three_quarter', 'side'), size=640, action=action, frame=frame)
else:
    export(KIND, animations=True)
