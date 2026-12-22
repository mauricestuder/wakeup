"""The robber: black balaclava, dark padded jacket, gloves, cargo trousers, boots.
The duffel bag is a separate object ('duffel', not skinned); the game hangs it on the chest bone
and makes it bigger as the loot piles up.
Animations: idle, walk, run, sneak, interact, drill, carry_run, dive."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa
from human import Body, J, mx, ARM_REST, walk_keys  # noqa

reset()

SKIN = mat('skin', '#b07c5c', rough=0.55)
KNIT = mat('balaclava', '#17181c', rough=0.95)
JACKET = mat('jacket', '#2a2f38', rough=0.7)
JACKET_D = mat('jacket_dark', '#1d2128', rough=0.7)
PANTS = mat('cargo', '#3b3f35', rough=0.85)
GLOVE = mat('glove', '#111214', rough=0.45)
BOOT = mat('boot', '#2a2019', rough=0.5)
SOLE = mat('sole', '#141414', rough=0.8)
ZIP = mat('zip_metal', '#a8adb5', rough=0.3, metal=0.9)
STRAP = mat('strap', '#191a1d', rough=0.6)
BAG = mat('duffel_canvas', '#22262b', rough=0.8)
BAG_TRIM = mat('duffel_trim', '#b3341f', rough=0.6)

b = Body('robber')
A = b.add
# ---- head under a balaclava: only the eyes and a strip of skin show
b.head(SKIN, eyes=True, face=False)
A(sphere('balaclava', 0.112, (0, 0.012, 1.7), KNIT, scale=(0.92, 1.0, 1.1), segs=24, rings=16), 'head')
A(sphere('bala_jaw', 0.085, (0, -0.025, 1.625), KNIT, scale=(0.96, 1.02, 0.92), segs=20, rings=12), 'head')
A(sphere('bala_nose', 0.024, (0, -0.104, 1.668), KNIT, scale=(0.95, 1.2, 1.4)), 'head')
A(box('eye_slot', (0.1, 0.03, 0.03), (0, -0.088, 1.706), SKIN, bevel=0.012, segs=3), 'head')
A(cyl('neck_knit', 0.06, 0.14, (0, 0.005, 1.55), KNIT, verts=16), 'neck')
# ---- jacket: padded, collar, zip, pockets
b.torso(JACKET, PANTS, chest_scale=1.05)
A(torus('collar', 0.07, 0.025, (0, 0.0, 1.5), JACKET_D, seg=20), 'chest')
A(box('zip', (0.008, 0.01, 0.2), (0, -0.118, 1.37), ZIP), 'chest')
for z in (1.25, 1.35, 1.43):
    A(box('quilt', (0.3 - abs(z - 1.33) * 0.6, 0.012, 0.008), (0, -0.118 + abs(z - 1.35) * 0.25, z), JACKET_D, bevel=0.003),
      'chest' if z > 1.3 else 'spine')
for sx in (1, -1):
    A(box('pocket', (0.09, 0.03, 0.07), (0.09 * sx, -0.105, 1.14), JACKET_D, bevel=0.012), 'spine')
A(box('belt', (0.33, 0.22, 0.04), (0, 0, 1.03), STRAP, bevel=0.015), 'hips')
b.arms(JACKET, GLOVE, cuff=JACKET_D, upper_r=(0.058, 0.05), fore_r=(0.05, 0.039))
b.legs(PANTS, BOOT, SOLE, thigh_r=(0.09, 0.064), shin_r=(0.062, 0.047), boot=True)
for sx in (1, -1):  # cargo pockets on the thighs
    A(box('cargo', (0.03, 0.09, 0.12), mx((0.172, -0.01, 0.74), sx), PANTS, bevel=0.014), 'thigh.' + ('L' if sx > 0 else 'R'))
body = b.finish()
arm = b.arm

# ---- duffel bag (separate, origin at the strap top so it hangs from the shoulder)
d = []
bag = capsule('bag', 0.13, 0.36, (0, 0, 0), BAG, scale=(1, 0.95, 1), segs=20)
bag.data.transform(Matrix.Rotation(math.radians(90), 4, 'Y'))
bag.data.transform(Matrix.Translation((0, 0, -0.3)))
d.append(bag)
d.append(torus('end', 0.12, 0.012, (0.31, 0, -0.3), BAG_TRIM, rot=(0, math.radians(90), 0)))
d.append(torus('end', 0.12, 0.012, (-0.31, 0, -0.3), BAG_TRIM, rot=(0, math.radians(90), 0)))
d.append(box('bag_zip', (0.5, 0.012, 0.012), (0, 0, -0.172), ZIP))
d.append(box('bag_band', (0.04, 0.27, 0.27), (0.12, 0, -0.3), BAG_TRIM, bevel=0.01))
d.append(box('bag_band', (0.04, 0.27, 0.27), (-0.12, 0, -0.3), BAG_TRIM, bevel=0.01))
d.append(torus('handle', 0.1, 0.012, (0, 0, -0.17), STRAP, rot=(math.radians(90), 0, 0)))
duffel = join('duffel', d)
duffel.location = (1.2, 0, 1.0)  # out of the way in previews; the game resets it

# ---- animations
R = ARM_REST
pose_action(arm, 'idle', [
    (1, {**R, 'spine': (2, 0, 0), 'chest': (0, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
    (30, {**R, 'spine': (3, 0, 0), 'chest': (2, 0, 0), 'head': (-2, 12, 0), 'hips': {'loc': (0, -0.006, 0)},
          'upperarm.L': (0, 0, 6), 'upperarm.R': (0, 0, -6)}),
    (60, {**R, 'spine': (2, 0, 0), 'chest': (0, 0, 0), 'head': (2, -14, 0), 'hips': {'loc': (0, 0, 0)}}),
    (90, {**R, 'spine': (2, 0, 0), 'chest': (0, 0, 0), 'head': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
])
pose_action(arm, 'walk', walk_keys(28, th=26, kn=45, ar=20, el=-14, chest=2))
pose_action(arm, 'run', walk_keys(18, th=48, kn=95, ar=48, el=-25, lean=12, bob=0.045, base_el=-80,
                                  twist=9, foot=18, chest=4))
pose_action(arm, 'sneak', walk_keys(32, th=18, kn=30, ar=8, el=-8, lean=24, bob=0.008, base_th=-42,
                                    base_kn=70, crouch=0.2, base_ar=-30, base_el=-70, twist=3, chest=8))
pose_action(arm, 'carry_run', walk_keys(18, th=44, kn=90, ar=40, el=-20, lean=14, bob=0.045, base_el=-75,
                                        twist=7, foot=16, chest=4))
# hands working at chest height (keypads, boxes, safe dial)
pose_action(arm, 'interact', [
    (1, {'upperarm.L': (-55, 0, 8), 'forearm.L': (-60, 0, 0), 'upperarm.R': (-50, 0, -8), 'forearm.R': (-65, 0, 0),
         'hand.L': (10, 0, 0), 'hand.R': (-10, 0, 0), 'spine': (6, 0, 0), 'chest': (4, 0, 0), 'head': (12, 0, 0)}),
    (7, {'upperarm.L': (-62, 0, 10), 'forearm.L': (-50, 0, 0), 'upperarm.R': (-48, 0, -8), 'forearm.R': (-70, 0, 0),
         'hand.L': (-15, 0, 0), 'hand.R': (5, 0, 0), 'spine': (6, 0, 0), 'chest': (5, 0, 0), 'head': (14, 4, 0)}),
    (13, {'upperarm.L': (-52, 0, 8), 'forearm.L': (-66, 0, 0), 'upperarm.R': (-58, 0, -10), 'forearm.R': (-55, 0, 0),
          'hand.L': (5, 0, 0), 'hand.R': (-20, 0, 0), 'spine': (6, 0, 0), 'chest': (4, 0, 0), 'head': (12, -4, 0)}),
    (19, {'upperarm.L': (-55, 0, 8), 'forearm.L': (-60, 0, 0), 'upperarm.R': (-50, 0, -8), 'forearm.R': (-65, 0, 0),
          'hand.L': (10, 0, 0), 'hand.R': (-10, 0, 0), 'spine': (6, 0, 0), 'chest': (4, 0, 0), 'head': (12, 0, 0)}),
])
# braced, both hands forward, shaking a little (the drill is added by the game)
drill = {'upperarm.L': (-70, 0, 12), 'forearm.L': (-30, 0, 0), 'upperarm.R': (-75, 0, -6), 'forearm.R': (-25, 0, 0),
         'spine': (10, 0, 0), 'chest': (4, 0, 0), 'head': (6, 0, 0), 'thigh.L': (-20, 0, 0), 'shin.L': (20, 0, 0),
         'thigh.R': (15, 0, 0), 'shin.R': (10, 0, 0), 'hips': {'loc': (0, -0.04, 0)}}
shake = dict(drill, **{'chest': (6, 2, 0), 'upperarm.R': (-73, 0, -5), 'hips': {'loc': (0, -0.045, 0)}})
pose_action(arm, 'drill', [(1, drill), (3, shake), (5, drill), (7, shake), (9, drill)])
# dive forward (into the car)
pose_action(arm, 'dive', [
    (1, {**R, 'spine': (0, 0, 0), 'hips': {'loc': (0, 0, 0)}}),
    (5, {'upperarm.L': (-60, 0, 10), 'upperarm.R': (-60, 0, -10), 'forearm.L': (-20, 0, 0), 'forearm.R': (-20, 0, 0),
         'spine': (20, 0, 0), 'thigh.L': (-50, 0, 0), 'shin.L': (90, 0, 0), 'thigh.R': (-40, 0, 0), 'shin.R': (80, 0, 0),
         'hips': {'loc': (0, -0.15, 0)}}),
    (10, {'upperarm.L': (-170, 0, 10), 'upperarm.R': (-170, 0, -10), 'forearm.L': (0, 0, 0), 'forearm.R': (0, 0, 0),
          'spine': (40, 0, 0), 'chest': (20, 0, 0), 'thigh.L': (30, 0, 0), 'shin.L': (10, 0, 0),
          'thigh.R': (20, 0, 0), 'shin.R': (20, 0, 0), 'hips': {'loc': (0, 0.1, 0)}}),
    (16, {'upperarm.L': (-170, 0, 10), 'upperarm.R': (-170, 0, -10), 'forearm.L': (0, 0, 0), 'forearm.R': (0, 0, 0),
          'spine': (50, 0, 0), 'chest': (25, 0, 0), 'thigh.L': (35, 0, 0), 'shin.L': (5, 0, 0),
          'thigh.R': (30, 0, 0), 'shin.R': (10, 0, 0), 'hips': {'loc': (0, 0.05, 0)}}),
])

out = cli_preview()
if out:
    action = sys.argv[sys.argv.index('--action') + 1] if '--action' in sys.argv else 'idle'
    frame = int(sys.argv[sys.argv.index('--frame') + 1]) if '--frame' in sys.argv else 1
    if '--nobag' in sys.argv:
        bpy.data.objects.remove(duffel)
    preview(out, views=('front', 'three_quarter', 'side'), size=640, action=action, frame=frame)
else:
    duffel.location = (0, 0, 0)
    export('robber', animations=True)
