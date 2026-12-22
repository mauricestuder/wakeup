"""Bank interior props (bank.glb): counter, glass screen, desk, chair, monitor, ATM, plant, sofa, column,
rope post, keypad, fuse box + lever, CCTV mount + head, laser post, door leaf, bin, painting frame.
Every object sits on the floor at the origin, front towards -Y (glTF +Z)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa

reset()
R90 = math.radians(90)

WOOD = mat('walnut', '#5b3a26', rough=0.35)
WOOD_D = mat('walnut_dark', '#3a2418', rough=0.35)
MARBLE = mat('marble', '#e6e1d8', rough=0.15)
MARBLE_D = mat('marble_dark', '#2e3a34', rough=0.15)
BRASS = mat('brass', '#c79a45', rough=0.25, metal=0.9)
STEEL = mat('steel', '#8b929b', rough=0.3, metal=0.85)
STEEL_D = mat('steel_dark', '#3d4249', rough=0.4, metal=0.7)
PLASTIC = mat('plastic_black', '#17181b', rough=0.4)
PLASTIC_G = mat('plastic_grey', '#b9bec5', rough=0.5)
SCREEN = mat('screen_glow', '#3fa4d8', rough=0.2, emit=1.4)
FABRIC = mat('fabric_green', '#2f4a3c', rough=0.95)
LEATHER = mat('leather', '#2b2422', rough=0.4)
LEAF = mat('leaf', '#2f6b3a', rough=0.6)
LEAF_L = mat('leaf_light', '#4c8a47', rough=0.6)
SOIL = mat('soil', '#2b1e16', rough=1.0)
POT = mat('pot', '#d9d4ca', rough=0.3)
ROPE = mat('rope_red', '#8e1c24', rough=0.8)
LED_G = mat('led_green', '#38ff7a', rough=0.3, emit=4)
LED_R = mat('led_red', '#ff3030', rough=0.3, emit=4)
GLASS = glass('counter_glass', '#d6ecf5', 0.18)
LENS = mat('lens', '#0b0d12', rough=0.05, metal=0.3)
CANVAS1 = mat('canvas_blue', '#33557a', rough=0.7)
CANVAS2 = mat('canvas_gold', '#d9a441', rough=0.7)


def counter():
    # 2 m wide teller counter
    p = [box('body', (2.0, 0.55, 1.0), (0, 0, 0.5), WOOD, bevel=0.015),
         box('top', (2.04, 0.7, 0.05), (0, 0, 1.05), MARBLE_D, bevel=0.012),
         box('kick', (1.98, 0.5, 0.1), (0, 0, 0.05), WOOD_D)]
    for x in (-0.67, 0, 0.67):
        p.append(box('panel', (0.56, 0.02, 0.7), (x, -0.28, 0.55), WOOD_D, bevel=0.012))
        p.append(box('trim', (0.6, 0.012, 0.02), (x, -0.285, 0.93), BRASS))
    return join('counter', p)


def counter_glass():
    p = [box('pane', (1.96, 0.012, 0.75), (0, -0.18, 1.45), GLASS)]
    for x in (-0.98, 0.98):
        p.append(cyl('post', 0.018, 0.8, (x, -0.18, 1.47), BRASS, verts=10))
    p.append(box('rail', (2.0, 0.03, 0.03), (0, -0.18, 1.85), BRASS))
    return join('counter_glass', p)


def desk():
    p = [box('top', (1.6, 0.8, 0.04), (0, 0, 0.74), WOOD, bevel=0.01)]
    for x in (-0.6, 0.6):
        p.append(box('pedestal', (0.36, 0.7, 0.7), (x, 0, 0.36), WOOD_D, bevel=0.01))
        for z in (0.2, 0.42, 0.62):
            p.append(box('drawer', (0.32, 0.02, 0.18), (x, 0.355, z), WOOD, bevel=0.006))
            p.append(cyl('knob', 0.012, 0.03, (x, 0.375, z), BRASS, rot=(R90, 0, 0), verts=10))
    p.append(box('modesty', (0.84, 0.02, 0.5), (0, -0.3, 0.45), WOOD_D))
    # desk lamp and papers
    p += [cyl('lamp_base', 0.09, 0.02, (0.55, -0.2, 0.77), BRASS, verts=20),
          cyl('lamp_stem', 0.012, 0.32, (0.55, -0.2, 0.93), BRASS, verts=8),
          cyl('lamp_shade', 0.13, 0.12, (0.55, -0.15, 1.1), MARBLE_D, verts=20, r2=0.07),
          box('papers', (0.21, 0.3, 0.015), (0.1, 0.05, 0.768), MARBLE, rot=(0, 0, 0.2)),
          box('papers2', (0.21, 0.3, 0.01), (0.15, 0.02, 0.778), PLASTIC_G, rot=(0, 0, -0.15))]
    return join('desk', p)


def monitor():
    return join('monitor', [box('stand', (0.22, 0.16, 0.015), (0, 0, 0.0075), PLASTIC, bevel=0.005),
                            cyl('neck', 0.018, 0.14, (0, 0.02, 0.08), PLASTIC, verts=10),
                            box('panel', (0.56, 0.03, 0.33), (0, 0, 0.31), PLASTIC, bevel=0.01),
                            box('screen', (0.52, 0.004, 0.29), (0, -0.017, 0.31), SCREEN)])


def chair():
    p = [cyl('seat', 0.24, 0.08, (0, 0, 0.48), LEATHER, verts=20, bevel=0.02),
         box('back', (0.42, 0.06, 0.55), (0, 0.24, 0.82), LEATHER, bevel=0.03, segs=3, rot=(math.radians(-8), 0, 0)),
         cyl('stem', 0.025, 0.3, (0, 0, 0.3), STEEL_D, verts=10)]
    for i in range(5):
        a = i / 5 * math.tau
        p.append(limb('leg', (0, 0, 0.13), (math.cos(a) * 0.28, math.sin(a) * 0.28, 0.06), 0.02, 0.015, STEEL_D, segs=8))
        p.append(sphere('caster', 0.03, (math.cos(a) * 0.29, math.sin(a) * 0.29, 0.03), PLASTIC, segs=10, rings=6))
    for x in (-0.24, 0.24):
        p.append(box('arm', (0.05, 0.3, 0.03), (x, 0.02, 0.68), PLASTIC, bevel=0.01))
        p.append(box('armpost', (0.03, 0.03, 0.2), (x, 0.08, 0.58), PLASTIC))
    return join('chair', p)


def atm():
    p = [box('body', (0.7, 0.6, 1.5), (0, 0.05, 0.75), STEEL_D, bevel=0.02),
         box('fascia', (0.6, 0.05, 0.95), (0, -0.27, 0.98), PLASTIC_G, bevel=0.015),
         box('screen', (0.36, 0.02, 0.28), (0, -0.3, 1.25), SCREEN, rot=(math.radians(-10), 0, 0)),
         box('sign', (0.7, 0.4, 0.22), (0, 0, 1.6), MARBLE_D, bevel=0.02),
         box('signglow', (0.55, 0.01, 0.12), (0, -0.205, 1.6), LED_G),
         box('shelf', (0.5, 0.14, 0.03), (0, -0.33, 1.0), STEEL, bevel=0.008),
         box('cash_slot', (0.26, 0.02, 0.05), (0, -0.3, 0.82), PLASTIC),
         box('card', (0.09, 0.02, 0.03), (0.2, -0.3, 1.12), LED_G)]
    for r in range(4):
        for c in range(3):
            p.append(box('key', (0.035, 0.035, 0.012), (-0.06 + c * 0.05, -0.36 + r * 0.035, 1.022), STEEL, bevel=0.004))
    return join('atm', p)


def plant():
    import random
    rnd = random.Random(4)
    p = [lathe('pot', [(0.0, 0), (0.16, 0), (0.2, 0.36), (0.22, 0.38), (0.19, 0.38), (0.0, 0.34)], material=POT, steps=24),
         cyl('soil', 0.18, 0.02, (0, 0, 0.35), SOIL, verts=20)]
    for i in range(16):
        a = i / 16 * math.tau + rnd.uniform(-0.2, 0.2)
        L = rnd.uniform(0.5, 0.95)
        lean = rnd.uniform(0.25, 0.75)
        leaf = sphere('leaf', 1.0, (0, 0, 0), LEAF if i % 3 else LEAF_L, segs=10, rings=8)
        for v in leaf.data.vertices:
            t = (v.co.z + 1) / 2
            v.co = Vector((v.co.x * 0.055 * math.sin(math.pi * min(1, t * 1.1 + 0.05)), v.co.y * 0.008, t * L))
            v.co.y -= (t ** 2) * L * 0.35
        leaf.rotation_euler = (lean, 0, a)
        leaf.location = (0, 0, 0.35)
        p.append(leaf)
    o = join('plant', p)
    return o


def sofa():
    p = [box('base', (1.9, 0.85, 0.22), (0, 0, 0.23), LEATHER, bevel=0.05, segs=3),
         box('back', (1.9, 0.22, 0.45), (0, 0.33, 0.55), LEATHER, bevel=0.08, segs=4, rot=(math.radians(-10), 0, 0))]
    for x in (-0.86, 0.86):
        p.append(box('arm', (0.2, 0.85, 0.42), (x, 0, 0.38), LEATHER, bevel=0.07, segs=4))
    for x in (-0.38, 0.38):
        p.append(box('cushion', (0.73, 0.62, 0.16), (x, -0.06, 0.41), LEATHER, bevel=0.06, segs=4))
    for x in (-0.8, 0.8):
        for y in (-0.33, 0.33):
            p.append(cyl('foot', 0.03, 0.12, (x, y, 0.06), BRASS, verts=10))
    return join('sofa', p)


def column():
    return join('column', [
        box('plinth', (0.86, 0.86, 0.2), (0, 0, 0.1), MARBLE, bevel=0.02),
        lathe('shaft', [(0.0, 0.2), (0.36, 0.2), (0.38, 0.26), (0.33, 0.32), (0.31, 0.4), (0.3, 2.5), (0.33, 2.6),
                        (0.38, 2.65), (0.36, 2.72), (0.0, 2.72)], material=MARBLE, steps=28),
        torus('ring', 0.33, 0.025, (0, 0, 0.36), BRASS, seg=32),
        torus('ring2', 0.33, 0.025, (0, 0, 2.55), BRASS, seg=32),
        box('capital', (0.84, 0.84, 0.16), (0, 0, 2.78), MARBLE, bevel=0.02)])


def rope_post():
    return join('rope_post', [cyl('base', 0.16, 0.03, (0, 0, 0.015), BRASS, verts=24, bevel=0.006),
                              cyl('post', 0.025, 0.9, (0, 0, 0.48), BRASS, verts=12),
                              sphere('knob', 0.045, (0, 0, 0.96), BRASS)])


def rope():
    # from x=0 to x=1, sagging
    pts = [(i / 10, 0, 0.86 - math.sin(math.pi * i / 10) * 0.16) for i in range(11)]
    return join('rope', [limb('seg', pts[i], pts[i + 1], 0.022, material=ROPE, segs=8) for i in range(10)])


def keypad():
    p = [box('case', (0.13, 0.035, 0.19), (0, 0, 0), STEEL_D, bevel=0.01),
         box('screen', (0.09, 0.006, 0.035), (0, -0.019, 0.062), SCREEN)]
    for r in range(4):
        for c in range(3):
            p.append(box('key', (0.022, 0.01, 0.02), (-0.03 + c * 0.03, -0.02, 0.025 - r * 0.028), PLASTIC_G, bevel=0.003))
    p.append(sphere('led', 0.007, (0.045, -0.019, 0.085), LED_R, segs=8, rings=6))
    return join('keypad', p)


def fuse_box():
    return join('fuse_box', [box('case', (0.42, 0.13, 0.6), (0, 0, 0.3), STEEL, bevel=0.012),
                             box('panel', (0.36, 0.01, 0.52), (0, -0.068, 0.3), STEEL_D),
                             box('warn', (0.1, 0.006, 0.1), (-0.1, -0.074, 0.48), CANVAS2)]
                + [box('breaker', (0.045, 0.02, 0.08), (-0.12 + (i % 4) * 0.07, -0.076, 0.1 + (i // 4) * 0.12), PLASTIC, bevel=0.004)
                   for i in range(8)])


def fuse_lever():
    return join('fuse_lever', [cyl('pivot', 0.02, 0.06, (0, 0, 0), STEEL, rot=(0, R90, 0), verts=12),
                               limb('arm', (0, 0, 0), (0, -0.02, 0.16), 0.012, material=STEEL, segs=8),
                               sphere('grip', 0.03, (0, -0.022, 0.18), LED_R)])


def cam_mount():
    return join('cam_mount', [cyl('plate', 0.06, 0.02, (0, 0.01, 0), PLASTIC_G, rot=(R90, 0, 0), verts=16),
                              limb('arm', (0, 0, 0), (0, -0.14, 0.03), 0.014, material=PLASTIC_G, segs=8),
                              sphere('joint', 0.03, (0, -0.15, 0.03), PLASTIC_G)])


def cam_head():
    # origin at the joint, lens towards -Y
    return join('cam_head', [box('body', (0.09, 0.24, 0.09), (0, -0.12, 0), PLASTIC_G, bevel=0.012),
                             box('visor', (0.11, 0.22, 0.012), (0, -0.14, 0.055), PLASTIC_G, bevel=0.004),
                             cyl('lens', 0.03, 0.03, (0, -0.245, 0), LENS, rot=(R90, 0, 0), verts=16)])


def laser_post():
    p = [box('base', (0.16, 0.16, 0.04), (0, 0, 0.02), STEEL_D, bevel=0.01),
         box('post', (0.08, 0.08, 1.3), (0, 0, 0.67), PLASTIC, bevel=0.012)]
    for z in (0.35, 0.75, 1.15):
        p.append(cyl('emitter', 0.022, 0.02, (0, -0.045, z), LED_R, rot=(R90, 0, 0), verts=12))
    return join('laser_post', p)


def door():
    # leaf 0.96 wide, hinge at x=0
    p = [box('leaf', (0.96, 0.05, 2.1), (0.48, 0, 1.06), WOOD, bevel=0.006)]
    for z in (0.6, 1.5):
        for y in (-0.028, 0.028):
            p.append(box('panel', (0.7, 0.006, 0.7), (0.48, y, z), WOOD_D, bevel=0.004))
    for y in (-0.05, 0.05):
        p.append(cyl('handle', 0.012, 0.14, (0.87, y, 1.02), BRASS, rot=(0, R90, 0), verts=10))
    return join('door', p)


def door_frame():
    # opening 1.0 wide, 2.12 high, centred
    return join('door_frame', [box('jamb', (0.08, 0.22, 2.2), (-0.54, 0, 1.1), WOOD_D, bevel=0.008),
                               box('jamb', (0.08, 0.22, 2.2), (0.54, 0, 1.1), WOOD_D, bevel=0.008),
                               box('head', (1.16, 0.22, 0.1), (0, 0, 2.17), WOOD_D, bevel=0.008)])


def picture():
    p = [box('frame', (0.9, 0.05, 0.66), (0, 0, 0), BRASS, bevel=0.015),
         box('canvas', (0.78, 0.01, 0.54), (0, -0.028, 0), CANVAS1),
         box('hill', (0.78, 0.004, 0.18), (0, -0.034, -0.18), LEAF),
         cyl('sun', 0.07, 0.004, (0.18, -0.034, 0.1), CANVAS2, rot=(R90, 0, 0), verts=20)]
    return join('picture', p)


def file_cabinet():
    p = [box('body', (0.48, 0.6, 1.32), (0, 0, 0.66), STEEL_D, bevel=0.01)]
    for i in range(4):
        z = 0.2 + i * 0.31
        p.append(box('drawer', (0.44, 0.02, 0.28), (0, -0.305, z), STEEL, bevel=0.006))
        p.append(box('pull', (0.12, 0.03, 0.02), (0, -0.325, z + 0.05), BRASS, bevel=0.004))
    return join('file_cabinet', p)


objs = [counter(), counter_glass(), desk(), monitor(), chair(), atm(), plant(), sofa(), column(), rope_post(), rope(),
        keypad(), fuse_box(), fuse_lever(), cam_mount(), cam_head(), laser_post(), door(), door_frame(), picture(),
        file_cabinet()]
out = cli_preview()
if out:
    keep = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    if keep:
        for o in list(objs):
            if o.name not in keep:
                bpy.data.objects.remove(o)
        objs = [o for o in objs if o.name in keep] if False else [bpy.data.objects[k] for k in keep]
    lineup(objs, 0.35)
    preview(out, views=('three_quarter',), size=700, aspect=2.4)
else:
    export('bank')
