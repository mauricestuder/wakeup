"""Shared semi-realistic humanoid (about 1.8 m, 7.5 heads tall) for Big Score.

Rigid skinning: every mesh part follows one bone. The outfit is built straight onto the body
(sleeves are the arms, trousers are the legs) so there is nothing to poke through.

Bones (faces -Y, its left is +X):
  hips > spine > chest > neck > head
  chest > upperarm.L/R > forearm.L/R > hand.L/R
  hips > thigh.L/R > shin.L/R > foot.L/R

Pose angles in pose_action are degrees in bone space:
  thigh / upperarm rx < 0 swings forward, shin rx > 0 bends the knee,
  forearm rx < 0 bends the elbow forward, spine / chest rx > 0 leans forward,
  upperarm rz > 0 lifts the left arm sideways (rz < 0 for the right).
"""
import math
from lib import *  # noqa

J = dict(
    hips=(0, 0, 0.95), spine=(0, 0, 1.08), chest=(0, 0, 1.30), neck=(0, 0, 1.50), head=(0, 0, 1.585),
    top=(0, 0, 1.82), sh=(0.19, 0, 1.445), el=(0.225, 0.01, 1.165), wr=(0.245, -0.01, 0.915),
    fing=(0.25, -0.02, 0.79), hip=(0.098, 0, 0.93), knee=(0.108, -0.01, 0.51), ank=(0.11, 0.02, 0.09),
    toe=(0.11, -0.13, 0.03),
)


def mx(p, sx):
    return (p[0] * sx, p[1], p[2])


def skeleton(name):
    b = [
        ('hips', J['hips'], J['spine'], None),
        ('spine', J['spine'], J['chest'], 'hips'),
        ('chest', J['chest'], J['neck'], 'spine'),
        ('neck', J['neck'], J['head'], 'chest'),
        ('head', J['head'], J['top'], 'neck'),
    ]
    for s, sx in (('L', 1), ('R', -1)):
        b += [
            (f'upperarm.{s}', mx(J['sh'], sx), mx(J['el'], sx), 'chest'),
            (f'forearm.{s}', mx(J['el'], sx), mx(J['wr'], sx), f'upperarm.{s}'),
            (f'hand.{s}', mx(J['wr'], sx), mx(J['fing'], sx), f'forearm.{s}'),
            (f'thigh.{s}', mx(J['hip'], sx), mx(J['knee'], sx), 'hips'),
            (f'shin.{s}', mx(J['knee'], sx), mx(J['ank'], sx), f'thigh.{s}'),
            (f'foot.{s}', mx(J['ank'], sx), mx(J['toe'], sx), f'shin.{s}'),
        ]
    return make_armature(name, b)


class Body:
    """Collects (mesh, bone) parts; finish() joins and skins them."""

    def __init__(self, name):
        self.name = name
        self.arm = skeleton(name + '_rig')
        self.parts = []

    def add(self, obj, bone):
        self.parts.append((obj, bone))
        return obj

    def finish(self):
        return bind_rigid(self.parts, self.arm, self.name)

    # ---------------------------------------------------------------- body building blocks
    def head(self, skin, hair=None, eyes=True, ears=True, nose=True, brows=None, face=True):
        A = self.add
        if not face:
            nose = ears = False
        A(sphere('skull', 0.104, (0, 0.012, 1.695), skin, scale=(0.9, 1.0, 1.1), segs=24, rings=16), 'head')
        if face:
            A(sphere('jaw', 0.078, (0, -0.03, 1.625), skin, scale=(0.95, 1.0, 0.9), segs=20, rings=12), 'head')
            A(sphere('chin', 0.035, (0, -0.085, 1.6), skin, scale=(1.3, 0.8, 0.9)), 'head')
        if nose:
            A(sphere('nose', 0.02, (0, -0.105, 1.675), skin, scale=(0.9, 1.3, 1.6)), 'head')
        if ears:
            for sx in (1, -1):
                A(sphere('ear', 0.028, (0.094 * sx, 0.01, 1.68), skin, scale=(0.4, 0.8, 1.2)), 'head')
        if eyes:
            white = mat('eye_white', '#e9e6df', rough=0.3)
            iris = mat('iris', '#2a1c14', rough=0.15)
            for sx in (1, -1):
                A(sphere('eye', 0.0145, (0.036 * sx, -0.086, 1.705), white, scale=(1, 0.6, 0.8)), 'head')
                A(sphere('iris', 0.0075, (0.036 * sx, -0.0945, 1.705), iris, scale=(1, 0.5, 1)), 'head')
        if brows:
            for sx in (1, -1):
                A(box('brow', (0.034, 0.012, 0.008), (0.037 * sx, -0.093, 1.726), brows, bevel=0.003,
                      rot=(0, math.radians(-8 * sx), 0)), 'head')
        if hair:
            A(sphere('hair', 0.108, (0, 0.02, 1.71), hair, scale=(0.92, 1.0, 1.05), segs=24, rings=14), 'head')
        self.add(cyl('neck', 0.052, 0.14, (0, 0.005, 1.55), skin, verts=16), 'neck')

    def torso(self, top, bottom, chest_scale=1.0, belly=1.0):
        A = self.add
        cs = chest_scale
        A(sphere('chest', 0.2, (0, 0.0, 1.36), top, scale=(0.98 * cs, 0.6 * cs, 0.75), segs=24, rings=14), 'chest')
        A(sphere('upper_back', 0.17, (0, 0.03, 1.4), top, scale=(1.05 * cs, 0.6, 0.6)), 'chest')
        A(sphere('waist', 0.165, (0, 0.012, 1.17), top, scale=(0.92 * belly, 0.56 * belly, 0.85), segs=22, rings=12), 'spine')
        A(sphere('pelvis', 0.17, (0, 0.0, 0.97), bottom, scale=(1.0, 0.66, 0.66), segs=22, rings=12), 'hips')
        for sx in (1, -1):
            A(sphere('shoulder', 0.062, mx((0.175, 0, 1.435), sx), top, scale=(1.05, 0.95, 0.85)), 'chest')

    def arms(self, sleeve, hand, cuff=None, upper_r=(0.052, 0.045), fore_r=(0.045, 0.034)):
        A = self.add
        for s, sx in (('L', 1), ('R', -1)):
            A(limb('upper', mx(J['sh'], sx), mx(J['el'], sx), upper_r[0], upper_r[1], sleeve, segs=16), f'upperarm.{s}')
            A(limb('fore', mx(J['el'], sx), mx(J['wr'], sx), fore_r[0], fore_r[1], sleeve, segs=16), f'forearm.{s}')
            if cuff:
                A(cyl('cuff', fore_r[1] + 0.008, 0.04, mx((0.244, -0.008, 0.94), sx), cuff, verts=14), f'forearm.{s}')
            A(box('palm', (0.03, 0.075, 0.085), mx((0.249, -0.012, 0.865), sx), hand, bevel=0.014, segs=3), f'hand.{s}')
            A(box('fingers', (0.026, 0.07, 0.06), mx((0.247, -0.016, 0.8), sx), hand, bevel=0.012, segs=3,
                  rot=(math.radians(-8), 0, 0)), f'hand.{s}')
            A(limb('thumb', mx((0.24, -0.045, 0.89), sx), mx((0.235, -0.07, 0.84), sx), 0.012, 0.01, hand), f'hand.{s}')

    def legs(self, trousers, shoe, sole, thigh_r=(0.078, 0.056), shin_r=(0.055, 0.04), boot=False):
        A = self.add
        for s, sx in (('L', 1), ('R', -1)):
            A(limb('thigh', mx(J['hip'], sx), mx(J['knee'], sx), thigh_r[0], thigh_r[1], trousers, segs=16), f'thigh.{s}')
            A(limb('shin', mx(J['knee'], sx), mx((0.11, 0.015, 0.13), sx), shin_r[0], shin_r[1], trousers, segs=16), f'shin.{s}')
            if boot:
                A(cyl('boot_top', 0.05, 0.16, mx((0.11, 0.02, 0.17), sx), shoe, verts=16), f'shin.{s}')
            A(box('shoe', (0.1, 0.25, 0.09), mx((0.11, -0.045, 0.06), sx), shoe, bevel=0.035, segs=3), 'foot.' + s)
            A(box('sole', (0.105, 0.26, 0.025), mx((0.11, -0.045, 0.0125), sx), sole, bevel=0.01), 'foot.' + s)


# ---------------------------------------------------------------- animation sets
ARM_REST = {'upperarm.L': (0, 0, 4), 'upperarm.R': (0, 0, -4), 'forearm.L': (-10, 0, 0), 'forearm.R': (-10, 0, 0)}


def walk_keys(n, th, kn, ar, el, lean=0.0, bob=0.02, base_th=0.0, base_kn=0.0, crouch=0.0,
              base_ar=0.0, base_el=-10.0, twist=5.0, foot=12.0, chest=0.0):
    """walkcycle() from lib plus feet that roll and a chest that counter-twists."""
    keys = walkcycle(n, th, kn, ar, el, lean=lean, bob=bob, base_th=base_th, base_kn=base_kn, crouch=crouch,
                     base_ar=base_ar, base_el=base_el, twist=twist)
    for i, (f, pose) in enumerate(keys):
        a = 'L' if i % 4 in (0, 1) else 'R'
        b = 'R' if a == 'L' else 'L'
        contact = i % 2 == 0
        pose[f'foot.{a}'] = (-foot if contact else 0, 0, 0)
        pose[f'foot.{b}'] = (foot * 1.4 if contact else foot * 0.5, 0, 0)
        sp = pose.get('spine', (0, 0, 0))
        pose['chest'] = (chest, -sp[1] * 0.8, 0)
        pose['neck'] = (0, -sp[1] * 0.5, 0)
    return keys
