"""The places to fight: python places.py yard market harbour metro. Writes ../models/place_<name>.glb"""
import math
import sys

import lib
from kit import K, R, export, shade
from lib import V, Matrix, rgb


def cloth(k, x, y, z, w, h, col, fold=.05, waves=5):
    """something that hangs: laundry, flags, awnings"""
    ph = R.random() * 6
    k['cloth'].sheet(lambda u, v: (x + (u - .5) * w, y + fold * math.sin(u * waves * 6 + ph) * (1 - v * .6), z - h * (1 - v)), 14, 4, rgb(col))


def yard():
    """a court between brick houses, late afternoon"""
    k = K()
    k.ground(-22, 22, -7, 7, '#c9c4bd', (60, 24))
    line = lambda w, d, x, y: k['plain'].box((w, d, .012), (x, y, .002), col=rgb('#d8d2c2'))
    line(13, .06, 0, 4.6), line(.06, 11, -6.5, -.9), line(.06, 11, 6.5, -.9), line(3.6, .06, 0, .2), line(.06, 4.4, -1.8, 2.4), line(.06, 4.4, 1.8, 2.4)
    for i in range(24):
        a, b = math.pi * (1 + i / 24), math.pi * (1 + (i + 1) / 24)
        p, q = V((math.cos(a) * 1.8, .2 + math.sin(a) * 1.8, .006)), V((math.cos(b) * 1.8, .2 + math.sin(b) * 1.8, .006))
        k['plain'].box(((q - p).length + .02, .06, .012), (p + q) / 2, (0, 0, math.atan2(q.y - p.y, q.x - p.x)), rgb('#d8d2c2'))
    k['plain'].box((3.6, 4.4, .006), (0, 2.4, 0), col=rgb('#7a3a2c'))
    # the hoop
    k.pipe('metal', [(0, 6.3, 0), (0, 6.3, 2.6), (0, 6.0, 3.3), (0, 5.55, 3.55)], .07, '#4a5058', 12)
    k.box('plain', (1.8, .05, 1.1), (0, 5.5, 3.0), '#e4e0d6')
    for w, h, x, z in ((1.8, .05, 0, 3.0), (1.8, .05, 0, 4.06), (.05, 1.1, -.88, 3.0), (.05, 1.1, .88, 3.0), (.6, .04, 0, 3.2), (.6, .04, 0, 3.62), (.04, .45, -.3, 3.2), (.04, .45, .3, 3.2)):
        k.box('plain', (w, .03, h), (x, 5.47, z), '#b8392c')
    ring = [V((math.cos(i / 20 * 6.283) * .23, 5.2 + math.sin(i / 20 * 6.283) * .23, 3.1)) for i in range(21)]
    k.pipe('plain', ring, .013, '#d8562c', 6)
    for i in range(12):
        for s in (1, -1):
            pts = [(math.cos((i + s * t * 2) / 12 * 6.283) * (.23 - .09 * t), 5.2 + math.sin((i + s * t * 2) / 12 * 6.283) * (.23 - .09 * t), 3.1 - t * .42) for t in (0, .33, .66, 1)]
            k.pipe('plain', pts, .005, '#e8e4da', 3)
    # houses
    k.house(-9.5, 7.2, 8.6, 3, 'brick', '#f0dfd2', .2, 1.75, glow=.9)
    k.house(-.6, 8.6, 8.8, 4, 'brick', '#c9b2a4', .15, 1.9, frame='#5a6a62', glow=.8)
    k.house(9.6, 7.0, 10.4, 3, 'plaster', '#d9b48a', .2, 2.0, frame='#8a4a38', glow=.9)
    k.house(-19, 7.5, 9.4, 4, 'plaster', '#b8bcae', .2, 1.9), k.house(20, 7.6, 9, 4, 'brick', '#ffe0cc', .2, 1.9)
    k.escape(-9.5, 7.2, 3.6, 3), k.escape(9.0, 7.0, 3.6, 3, col='#5a3a30')
    # ground floors: doors, shutters, pipes
    for x, y, c in ((-7.2, 7.2, '#3f5f58'), (6.6, 7.0, '#5a2f2a'), (-1.6, 8.6, '#4a5668')):
        k.box('metal', (1.06, .1, 2.2), (x, y - .02, 0), c), k.box('concrete', (1.4, .22, .18), (x, y - .06, 2.2), '#c8c2b6'), k.box('concrete', (1.6, .7, .16), (x, y - .3, 0), '#c8c2b6')
        k['glow'].ball(.09, (x, y - .16, 2.62), col=shade('#ffd090', 2.0))
    k.box('corr', (3.2, .1, 2.6), (-11, 7.17, 0), '#7f8f96'), k.box('corr', (3.4, .1, 2.6), (11.2, 6.97, 0), '#a8683a')
    for x, y in ((-5.4, 7.2), (4.5, 7.0), (3.6, 8.6), (13.8, 7.0)):
        k.pipe('metal', [(x, y - .1, 0), (x, y - .1, 12)], .055, '#7a746a', 8)
    k.ac(-12.4, 7.2, 4.0), k.ac(12.9, 7.0, 7.2), k.ac(2.6, 8.6, 4.1)
    # wall with paint
    k.box('concrete', (9.2, .25, 2.3), (-.9, 7.3, 0), '#d8d2c8'), k.box('concrete', (9.4, .34, .12), (-.9, 7.3, 2.3), '#c0bab0')
    k.decal(0, 3.1, (-3.1, 7.16, 1.2)), k.decal(3, 2.3, (2.2, 7.16, 1.2)), k.decal(12, 1.5, (0, 7.15, 1.0)), k.decal(1, 2.2, (-11.1, 7.1, 1.5))
    k.decal(4, 1.0, (5.6, 6.98, 1.6)), k.decal(6, 1.0, (8.2, 6.98, 1.7)), k.decal(7, .9, (8.95, 6.98, 1.5)), k.decal(4, .9, (-8.6, 7.18, 1.6)), k.decal(2, 2.4, (11.3, 6.88, 1.4))
    # fence, bench, bins, tree
    for a, b in ((-13, -7), (7.4, 13)):
        k.fence(b - a, 3, ((a + b) / 2, 5.6, 0))
        for i in range(int((b - a) / 2) + 1):
            k.rod('metal', (a + i * 2, 5.6, 0), (a + i * 2, 5.6, 3.05), .035, '#8a9094')
        k.rod('metal', (a, 5.6, 3.0), (b, 5.6, 3.0), .028, '#8a9094')
    for x in (-4.9, 4.7):
        for i in range(3):
            k.box('wood', (2.2, .12, .04), (x, 5.9 + i * .15, .45), '#b89068')
        k.box('wood', (2.2, .04, .14), (x, 6.35, .72), '#b89068'), k.box('wood', (2.2, .04, .14), (x, 6.37, .9), '#b89068')
        for q in (-.9, .9):
            k.box('concrete', (.12, .5, .45), (x + q, 6.05, 0), '#a8a49c')
    k.bin(-7.4, 6.2, '#2f6a52', .08), k.bin(8.6, 6.2, '#3a4f7a', -.06)
    for x, y, r in ((-6.2, 6.3, .34), (-6.0, 5.8, .27), (7.4, 6.2, .3), (10, 6.2, .36), (10.5, 5.9, .28)):
        k.bag(x, y, r)
    k.crate(3.2, 6.6, 0, .7, .5, .5, yaw=.2), k.crate(3.25, 6.6, .5, .6, .45, .45, yaw=-.1), k.drum(-3.0, 6.7, '#a04a2c')
    k.tree(6.3, 6.2, 5.6, ('#4a6a2c', '#93a03e'), 3), k.tree(-13.6, 6.4, 6.4, ('#3f5f2a', '#86983a'), 5)
    # a radio and a ball
    k.box('plain', (.62, .18, .32), (2.9, 5.6, 0), '#23252a', a=.3)
    for q in (-.18, .18):
        k['plain'].cone(.12, .12, .02, (2.9 + q, 5.5, .16), (math.pi / 2, 0, 0), rgb('#70747a', .6), 18)
    k.box('glow', (.16, .01, .05), (2.9, 5.505, .25), '#70e0ff'), k['plain'].ball(.12, (-2.4, 5.4, .12), col=rgb('#c8622a'), n=18)
    # over the court: washing and bulbs
    for y, z, x0, x1, n in ((7.0, 7.6, -5.2, 4.4, 9), (6.9, 10.4, -5.2, 4.4, 8)):
        k.cable((x0, y, z), (x1, y, z), .3, .01, '#c8c4b8')
        for i in range(n):
            t = (i + .5) / n
            c = R.choice(['#d8d4c8', '#b03a34', '#3a5f8a', '#d8a84a', '#e8e4da', '#5a8a70', '#c87a9a'])
            cloth(k, x0 + (x1 - x0) * t, y, z - 1.2 * t * (1 - t), R.uniform(.55, .95), R.uniform(.6, 1.2), c)
    k.bulbs((-7, 6.4, 4.9), (7.4, 6.2, 4.7), 15, .55, col='#ffa848', k=1.5), k.cable((-5.3, 7, 9), (4.5, 7, 8.4), .5), k.cable((-9, 5, 11), (12, 6, 10), 1.2)
    k.lamp(-6.6, 6.6, 5.2), k.lamp(12, 6.4, 5.4)
    # water tower and far houses
    k['wood'].cone(1.5, 1.4, 2.8, (-7.5, 11, 16.2), col=rgb('#b08a68'), n=20), k['metal'].cone(1.65, .1, 1.0, (-7.5, 11, 18.1), col=rgb('#6a6e70'), n=20)
    for a in range(4):
        k.rod('metal', (-7.5 + math.cos(a * 1.57 + .78) * 1.2, 11 + math.sin(a * 1.57 + .78) * 1.2, 11.5), (-7.5 + math.cos(a * 1.57 + .78) * 1.1, 11 + math.sin(a * 1.57 + .78) * 1.1, 14.9), .07, '#4a4a4c')
    k.skyline(34, -60, 60, 16, 36, '#a88f80', .06, .5), k.skyline(60, -90, 90, 30, 62, '#b8a598', .0)
    export('yard', {'': k})


def stall(k, x, y, w, col, col2, name, sign='#ffffff', goods=0):
    """a market stall with a striped roof"""
    for i in (-1, 1):
        for j in (0, 1.7):
            k.rod('metal', (x + i * w / 2, y + j, 0), (x + i * w / 2, y + j, 2.5 + j * .2), .03, '#9a9ea2')
    n = int(w / .22)
    for i in range(n):
        a, b = x - w / 2 - .1 + (w + .2) * i / n, x - w / 2 - .1 + (w + .2) * (i + 1) / n
        c = rgb(col if i % 2 else col2)
        k['cloth'].quad([(a, y - .75, 2.28), (b, y - .75, 2.28), (b, y + 1.8, 2.95), (a, y + 1.8, 2.95)], c)
        m = (a + b) / 2
        k['cloth'].quad([(a, y - .75, 2.28), (a, y - .76, 2.08), (m, y - .76, 2.0), (m, y - .75, 2.28)], c), k['cloth'].quad([(m, y - .75, 2.28), (m, y - .76, 2.0), (b, y - .76, 2.08), (b, y - .75, 2.28)], c)
    k.box('wood', (w, .7, .08), (x, y + .1, .92), '#c89a68'), k.box('wood', (w, .06, .92), (x, y - .2, 0), '#a87a50')
    k.box('plain', (w * .7, .03, .42), (x, y - .25, .3), sign)
    k.text(name, .3, (x, y - .285, .51), '#1c1c20' if sign != '#1c1c20' else '#f0e6d0', mat='plain', depth=.004)
    k.box('plaster', (w, .06, 2.6), (x, y + 1.7, 0), '#6a5a52')
    for i in range(int(w / .5)):                    # shelf at the back
        for z in (1.3, 1.75):
            k['plain'].cone(.05, .035, .24, (x - w / 2 + .3 + i * .5 + R.uniform(-.05, .05), y + 1.55, z + .13), col=rgb(R.choice(['#b8402c', '#2f7a52', '#d8a83a', '#6a3a7a', '#d8d4c8']), .1), n=10)
    for z in (1.3, 1.75):
        k.box('wood', (w - .1, .24, .03), (x, y + 1.55, z - .02), '#8a6a4a')
    if goods == 0:                                  # fruit
        for i in range(int(w / .62)):
            cx = x - w / 2 + .38 + i * .62
            k.crate(cx, y + .06, 1.0, .56, .16, .5, '#c8a070')
            c = R.choice(['#d87a22', '#b82f2a', '#7a9a2e', '#d8b02e', '#6a2f5a'])
            for a in range(4):
                for b in range(4):
                    k['plain'].ball(.062, (cx - .19 + a * .125, y - .1 + b * .12, 1.17 + R.uniform(0, .04)), col=shade(c, R.uniform(.7, 1.15)), n=6)
    if goods == 1:                                  # pots
        for i in range(int(w / .75)):
            cx = x - w / 2 + .45 + i * .75
            k['metal'].lathe([(0, 1.0), (.2, 1.0), (.23, 1.05), (.24, 1.32), (.26, 1.33), (.22, 1.34), (.21, 1.28), (0, 1.28)], Matrix.Translation((cx, y + .1, 0)), rgb('#c4c8cc'), 18)
            k['plain'].cone(.21, .21, .01, (cx, y + .1, 1.29), col=rgb(R.choice(['#a85a22', '#c8902e', '#7a2a1c'])), n=18)
    if goods == 2:                                  # fish on ice
        k.box('plain', (w - .2, .56, .12), (x, y + .08, 1.0), '#dcecf4')
        for i in range(int(w / .2)):
            k['plain'].ball(.13, (x - w / 2 + .25 + i * .2, y + R.uniform(-.05, .1), 1.15), (.32, 1.25, .3), shade(R.choice(['#8aa0b0', '#c87a62', '#b8c4cc']), 1)[:3] + (.5,), 8, rot=(0, 0, R.uniform(-.2, .2)))
    k.box('glow', (w * .7, .05, .04), (x, y + .5, 2.46), '#fff0d0')


def lantern(k, x, y, z, col='#ff4a2a', s=1.0, g=1.5):
    k.rod('plain', (x, y, z + .2 * s), (x, y, z + .5), .006, '#1a1a1a', 4)
    k['glow'].lathe([(.06 * s, z - .2 * s), (.17 * s, z - .12 * s), (.21 * s, z), (.17 * s, z + .12 * s), (.06 * s, z + .2 * s)], Matrix.Translation((x, y, 0)), lambda p: shade(col, g * (.75 + .5 * math.cos((p.z - z) * 7))), 12)
    for q in (-.21, .21):
        k['plain'].cone(.065 * s, .065 * s, .03, (x, y, z + q * s), col=rgb('#2a1a14'), n=10)


def market():
    """a narrow street full of stalls, night, just after the rain"""
    k = K()
    k.ground(-22, 22, -7, 9, '#b4b0ac', (60, 24))
    k.house(-13.5, 8.4, 9, 4, 'plaster', '#8f7f8a', .45, 1.8, glow=1.1), k.house(-4.4, 8.9, 8.8, 5, 'brick', '#b09a92', .45, 1.75, glow=1.1, frame='#3a4a58'), k.house(4.6, 8.5, 9, 4, 'plaster', '#7f9088', .5, 1.8, glow=1.1)
    k.house(13.8, 8.8, 9.2, 5, 'brick', '#a88a80', .45, 1.85, glow=1.1, frame='#4a3a38'), k.house(-22, 8.2, 8, 4, 'brick', '#9a8a88', .4), k.house(22.4, 8.2, 8, 4, 'plaster', '#8a8494', .4)
    stall(k, -7.6, 5.2, 3.6, '#c8342c', '#efe6d4', 'NOODLES', '#f0c050', 1), stall(k, -3.0, 5.7, 3.2, '#1f8a80', '#efe6d4', 'FRUIT', '#e8e0cc', 0)
    stall(k, 3.4, 5.6, 3.6, '#d89a28', '#7a2a24', 'FRESH FISH', '#d8ecf4', 2), stall(k, 8.2, 5.2, 3.4, '#5a3a8a', '#e8dcf0', 'HOT TEA', '#e8b8d0', 1), stall(k, 13, 5.6, 3.6, '#c8342c', '#e8e0cc', 'DUMPLINGS', '#f0c050', 1), stall(k, -12.4, 5.6, 3.6, '#2a5a9a', '#e8e0cc', 'PHONES', '#e8e0cc', 0)
    # shop windows behind the stalls
    for x in (-11, -5.4, .2, 5.6, 11.2):
        y = 8.3
        k.box('metal', (2.6, .16, .14), (x, y + .05, 2.62), '#5a5e62'), k.pane(2.4, 2.4, (x, y, 1.4), 1.0, R.choice([0, 1, 4, 7]))
    # neon
    def neon(txt, h, x, y, z, c, g=3.2, vert=False, box=True):
        t = '\n'.join(txt) if vert else txt
        w, hh = (h * .85, h * .85 * len(txt) + .35) if vert else (h * .5 * len(txt) + .5, h * 1.35)
        if box:
            k.box('metal', (w, .16, hh), (x, y + .12, z - hh / 2), '#26282e')
            for a, b, s, t2 in ((0, -hh / 2 + .05, w - .1, .025), (0, hh / 2 - .05, w - .1, .025)):
                k['glow'].box((s, .025, t2), (x + a, y + .02, z + b), col=shade(c, g * .7))
            for a in (-w / 2 + .05, w / 2 - .05):
                k['glow'].box((.025, .025, hh - .1), (x + a, y + .02, z), col=shade(c, g * .7))
        k.text(t, h, (x, y, z), c, g, 'big', tube=.016 if not vert else 0)
    neon('BOXING', .62, -4.4, 7.9, 4.35, '#ff3a5a', 4), neon('24 H', .8, 5.0, 7.9, 4.2, '#38d8ff', 3.4), neon('HOTEL', .78, -9.2, 7.6, 6.2, '#ffb038', 1.7, True), neon('TEA', .8, .35, 7.7, 6.2, '#50ff9a', 1.5, True), neon('KARAOKE', .55, 11.4, 8.2, 4.3, '#ff5ae0', 3.6), neon('RAMEN', .75, 8.9, 7.5, 6.3, '#ff4a3a', 1.7, True), neon('ARCADE', .62, -13.8, 7.9, 4.3, '#7a7aff', 4)
    # a fist in neon
    f = [(0, 0), (0, .5), (.12, .66), (.3, .68), (.34, .6), (.42, .72), (.58, .72), (.63, .62), (.72, .7), (.86, .68), (.9, .58), (1.0, .62), (1.12, .55), (1.12, .1), (.95, -.12), (.95, -.4), (.2, -.4), (.2, -.12), (0, 0)]
    k.pipe('glow', [(-1.3 + p[0] * 1.1, 8.7, 6.9 + p[1] * 1.1) for p in f], .022, '#ffffff', 6)
    for v in k['glow'].bm.verts:
        if 6.2 < v.co.z < 7.9 and abs(v.co.y - 8.7) < .05 and -1.4 < v.co.x < .1:
            k['glow'].paint([v], shade('#ffd040', 3.4))
    # across the street
    for y, z, n, c in ((4.4, 4.0, 11, '#ff4a2a'), (6.6, 4.9, 10, '#ffb040')):
        k.cable((-14, y, z + .9), (14, y, z + .9), .9)
        for i in range(n):
            t = (i + .5) / n
            lantern(k, -14 + 28 * t, y, z + .4 - 3.6 * t * (1 - t) * .9, c, R.uniform(1.1, 1.5), 1.3)
    k.bulbs((-14, 5.2, 3.7), (14, 5.2, 3.7), 26, .5, '#ffa43c', 1.5), k.cable((-10, 7, 9), (10, 7.6, 8), .8), k.cable((-14, 6.5, 7.4), (5, 7.6, 9.4), .6)
    for x in (-5.3, -.9, 1.1, 5.7, 10.4):
        for q in range(2):
            sx, sy = x + R.uniform(-.2, .2), 4.7 + q * .5
            k['plain'].cone(.16, .16, .04, (sx, sy, .46), col=rgb(R.choice(['#c8342c', '#2a6ab0', '#d8a83a'])), n=14)
            for a in range(3):
                k.rod('plain', (sx + math.cos(a * 2.1) * .1, sy + math.sin(a * 2.1) * .1, .45), (sx + math.cos(a * 2.1) * .17, sy + math.sin(a * 2.1) * .17, 0), .013, '#4a4e54', 5, .5)
    k.crate(-5.6, 5.6, 0, .7, .5, .5), k.crate(-5.6, 5.65, .5, .65, .45, .5, yaw=.2), k.crate(1.0, 6.2, 0, .8, .6, .6, yaw=-.15), k.crate(6.0, 6.3, 0, .7, .5, .5), k.crate(6.1, 6.3, .5, .6, .4, .5, yaw=.3), k.bag(.4, 6.0), k.bag(10.6, 6.0, .3), k.drum(-10.1, 5.9, '#2f7a52')
    for x, z in ((-2.6, 4.2), (6.9, 7.4), (-12.2, 7.4), (15.4, 4.4), (2.2, 7.5)):
        k.ac(x, 8.6, z)
    k.decal(5, 1.0, (-.1, 8.28 + .55, 1.7)), k.decal(4, 1.0, (8.3, 8.45, 1.6))
    for x, y in ((-9.0, 8.4), (.05, 8.5), (9.15, 8.5)):
        k.pipe('metal', [(x, y - .1, 0), (x, y - .1, 16)], .06, '#4a4a4e', 8)
    k.skyline(26, -50, 50, 20, 44, '#262a3c', .35, 1.1), k.skyline(48, -80, 80, 36, 78, '#2c3048', .3, .8, '#a8c8ff')
    export('market', {'': k})


def harbour():
    """the quay in the first light, fog over the water"""
    k = K()
    k.ground(-26, 26, -7, 8.2, '#cfcbc4', (60, 22))
    k.box('concrete', (52, .5, .28), (0, 8.4, 0), '#c8bfa8'), k.box('concrete', (52, .3, 3), (0, 8.7, -2.8), '#8a8680')
    for i in range(26):
        k.box('plain', (1.0, .52, .02), (-25 + i * 2, 8.4, .275), '#d8a82a')
    # paint on the ground
    for x in (-7.5, 7.5):
        k['plain'].box((.1, 15, .01), (x, .5, .003), col=rgb('#c8a23a'))
    k['plain'].box((30, .1, .01), (0, 3.4, .003), col=rgb('#c8a23a'))
    # containers
    for x, y, z, c, a in ((-9.6, 5.7, 0, '#b8442f', 0), (-9.9, 5.8, 2.6, '#2f6a8a', .02), (-9.3, 5.6, 5.2, '#c8963a', -.02), (-16.2, 5.6, 0, '#3a6a4c', 0), (-16.4, 5.7, 2.6, '#a8a49a', .02), (10.2, 5.8, 0, '#2a5a94', 0), (10.6, 5.7, 2.6, '#b84a30', -.03), (16.8, 5.7, 0, '#c8963a', 0), (16.6, 5.8, 2.6, '#3a6a6a', .02), (16.8, 5.7, 5.2, '#a83a2e', 0)):
        k.container(x, y, z, c, yaw=a)
    k.decal(9, 2.6, (-9.7, 4.44, 1.5)), k.decal(0, 2.3, (10.6, 4.55, 1.3)), k.decal(13, 2.0, (-15.4, 4.35, 1.3)), k.decal(12, 1.3, (8.3, 4.55, 1.3)), k.decal(11, 1.4, (15.9, 4.45, 1.4))
    # bollards with ropes
    for x in (-5.2, 0, 5.2):
        k['metal'].lathe([(0, .28), (.24, .28), (.2, .36), (.17, .62), (.26, .7), (.27, .78), (.2, .84), (0, .85)], Matrix.Translation((x, 8.35, 0)), rgb('#2c3034'), 20)
    k.pipe('plain', [(-5.2, 8.2, .6), (-5.6, 8.7, .5), (-7.6, 10.4, 1.2), (-10, 12, 3.4)], .05, '#b8a27a', 8), k.pipe('plain', [(5.2, 8.2, .6), (5.0, 8.7, .2), (4.8, 9.0, -1.0), (4.7, 9.2, -2)], .05, '#b8a27a', 8)
    for t in range(5):
        r = .42 - t * .015
        k.pipe('plain', [(3.0 + math.cos(i / 16 * 6.283) * r, 7.3 + math.sin(i / 16 * 6.283) * r, .05 + t * .085) for i in range(17)], .045, '#a8946c', 6)
    # a ship
    def hull(u, v):
        x = -44 + 40 * u
        w = 3.4 * min(1, (1 - u) * 5) ** .6
        return (x + v * 2.4 * max(0, u - .8) * 5, 15.5 - w * (.75 + .25 * v), -1.6 + v * 7.4 + max(0, u - .75) * 6 * v)
    k['corr'].sheet(hull, 40, 8, lambda u, v, p: rgb('#8a2f28') if p[2] < .4 else rgb('#1f3148') if p[2] < 4.8 else rgb('#d8d4c8'))
    k.box('metal', (30, 5, .2), (-28, 17, 5.6), '#5a4a42'), k.text('MARLENE', 1.0, (-10.6, 12.0, 4.0), '#e8e4d8', mat='plain')
    for i, c in enumerate(['#b84a30', '#2f6a8a', '#c8963a', '#3a6a4c', '#a8a49a', '#2a5a94', '#b8442f']):
        k.container(-19 - i * 3.0 * 2.05 / 2, 16.6, 5.8 + (i % 2) * 2.6, c, 6.0, ends=False)
        k.container(-19 - i * 3.0 * 2.05 / 2, 16.6, 5.8, R.choice(['#b84a30', '#2f6a8a', '#c8963a']), 6.0, ends=False)
    k.box('metal', (5, 5, 7), (-41, 17, 5.6), '#e0dcd0')
    for i in range(3):
        k.box('glow', (4.4, .05, .55), (-41, 14.47, 7.2 + i * 1.9), '#ffe0a8')
    # crane
    def crane(x, y, s, c):
        for i in (-1, 1):
            for j in (-1, 1):
                k.rod('metal', (x + i * 3 * s, y + j * 3 * s, 0), (x + i * 2.6 * s, y + j * 2.6 * s, 17 * s), .32 * s, c, 8)
            k.rod('metal', (x + i * 3 * s, y - 3 * s, 7 * s), (x + i * 3 * s, y + 3 * s, 7 * s), .22 * s, c, 6), k.rod('metal', (x - 3 * s, y + i * 3 * s, 11 * s), (x + 3 * s, y + i * 3 * s, 11 * s), .22 * s, c, 6), k.rod('metal', (x - 3 * s, y + i * 3 * s, 4 * s), (x + 3 * s, y + i * 3 * s, 11 * s), .14 * s, c, 6)
        k.box('metal', (30 * s, 1.6 * s, 1.5 * s), (x - 5 * s, y, 17 * s), c), k.rod('metal', (x, y, 18 * s), (x, y, 25 * s), .4 * s, c, 8)
        for q in (-18, 8):
            k.rod('plain', (x, y, 25 * s), (x + q * s, y, 18.4 * s), .09 * s, '#4a4a4c', 5)
        k.box('plaster', (2.2 * s, 2 * s, 2 * s), (x - 4 * s, y - .3 * s, 14.6 * s), '#e8e4d8'), k.box('glow', (1.7 * s, .05, .8 * s), (x - 4 * s, y - 1.33 * s, 15.2 * s), '#ffd890')
        for q in (-.6, .6):
            k.rod('plain', (x - 11 * s + q, y, 17 * s), (x - 11 * s + q, y, 10.6 * s), .04 * s, '#2a2a2c', 4)
        k.container(x - 11 * s, y, 8 * s, '#c8963a', 6, ends=False)
    crane(16, 24, 1.15, '#c8542c'), crane(-14, 46, 1.4, '#7a8288'), crane(40, 60, 1.5, '#7a8288')
    # things
    for x, y, c in ((-5.7, 5.6, '#2f6a8a'), (-5.1, 5.9, '#c8542c'), (-5.5, 6.3, '#2f6a8a'), (6.3, 6.6, '#3a7a52'), (6.9, 6.2, '#3a7a52')):
        k.drum(x, y, c)
    for i in range(3):
        k.crate(4.4, 7.2, i * .16, 1.2, .14, 1.0, '#b89a70')
    k.crate(4.35, 7.2, .5, .9, .7, .8), k.crate(-3.8, 7.1, 0, .9, .7, .7, yaw=.2), k.crate(-3.0, 7.2, 0, .8, .6, .7, yaw=-.1), k.crate(-3.5, 7.15, .7, .8, .55, .6, yaw=.05)
    k.lamp(-6.7, 7.4, 6.2, 1.2, light='#ffd0a0', k=3.4), k.lamp(6.7, 7.4, 6.2, 1.2, light='#ffd0a0', k=3.4)
    for i in range(14):
        a = i / 14 * 6.283
        k['plain'].ball(.16, (-7.3 + math.cos(a) * .24, 7.0, .42 + math.sin(a) * .24), col=rgb('#1c1c1e'), n=8)
    k.skyline(110, -140, 140, 10, 34, '#7f8a94', .12, .5)
    w = K()
    w.ground(-140, 140, 8.9, 120, '#ffffff', (2, 2), -1.5, 'water')
    export('harbour', {'': k, 'sea': w})


def metro():
    """the last platform, under the street"""
    k = K()
    k.ground(-26, 26, -7, 4.3, '#bdbab4', (60, 20))
    k.box('concrete', (52, .3, 1.2), (0, 4.45, -1.2), '#9a958c'), k.box('concrete', (52, .5, .06), (0, 4.3, -.055), '#d8d4ca')
    k['plain'].box((52, .42, .012), (0, 3.55, .004), col=rgb('#d8a82a'))
    for i in range(130):
        for j in range(2):
            k['plain'].cone(.05, .035, .012, (-26 + i * .4, 3.46 + j * .18, .012), col=rgb('#b88a1c'), n=6)
    k.box('concrete', (52, 3.6, .1), (0, 6.2, -1.3), '#4a4844')
    for i in range(70):
        k.box('wood', (.24, 2.3, .1), (-26 + i * .75, 6.2, -1.2), '#6a5a4a')
    for y in (5.5, 6.9):
        k.box('metal', (52, .07, .14), (0, y, -1.1), '#b0a8a0', a=.8)
    # wall over there
    k.box('tile', (52, .3, 3.3), (0, 8.15, -.2), '#ffffff'), k.box('concrete', (52, .4, 1.1), (0, 8.1, -1.3), '#6a665e')
    k.box('tile', (52, .32, .16), (0, 8.13, .75), '#2f6a5c'), k.box('tile', (52, .32, .5), (0, 8.13, 2.55), '#2f6a5c')
    for x in (-15, -5, 5, 15):
        k.box('plain', (3.6, .06, .52), (x, 7.95, 2.0), '#17323a'), k.text('OLD MILL', .42, (x, 7.9, 2.27), '#f0ece0', 1.4, depth=.006)
    ads = [(-18.6, 5), (-11, 4), (-8.6, 6), (-1.2, 5), (1.2, 4), (8.8, 7), (11.2, 6), (18.4, 4)]
    for x, i in ads:
        k.box('metal', (1.55, .08, 1.62), (x, 7.98, .2), '#8a8e92', a=.7), k.decal(i, 1.62, (x, 7.92, 1.01))
    k.decal(3, 2.0, (-3.2, 7.98, .9)), k.decal(2, 1.9, (13.6, 7.98, 1.0)), k.decal(12, 1.2, (3.5, 7.98, .8))
    for z in (2.95, 3.1):
        k.pipe('metal', [(-26, 7.9, z), (26, 7.9, z)], .045, '#5a5e60', 8)
    # columns, ceiling, light
    for x in (-12.4, -6.2, 6.2, 12.4):
        k.box('tile', (.62, .62, 3.6), (x, 3.0, 0), '#ffffff'), k.box('tile', (.66, .66, .4), (x, 3.0, 0), '#2f6a5c'), k.box('tile', (.64, .64, .2), (x, 3.0, 2.3), '#2f6a5c')
        k.box('concrete', (.9, .9, .24), (x, 3.0, 3.36), '#a8a49a'), k.decal(8 if False else 15, .9, (x, 2.66, 1.75))
    k.box('concrete', (52, 15, .4), (0, 1.0, 3.95), '#a8a59c')
    for x in range(-24, 25, 3):
        k.box('concrete', (.35, 15, .36), (x + 1.55, 1.0, 3.6), '#98958c')
    for y in (1.9, 5.0):
        for x in range(-24, 25, 3):
            k.box('metal', (1.7, .22, .08), (x, y, 3.78), '#d8d8d4'), k['glow'].box((1.55, .13, .05), (x, y, 3.74), col=shade('#e8f4ff', 3.0 if (x * 7 + int(y)) % 5 else .5))
    # signs
    k.box('metal', (3.0, .14, .5), (0, 2.6, 2.95), '#17181c'), k.text('LAST TRAIN  00:58', .3, (0, 2.51, 3.2), '#ffb03a', 2.6, depth=.004)
    for q in (-1.3, 1.3):
        k.rod('metal', (q, 2.6, 3.4), (q, 2.6, 3.96), .02, '#5a5e60')
    # benches, bins, a kiosk
    for x in (-9.3, 9.3):
        for i in range(4):
            k.box('wood', (2.3, .1, .04), (x, 2.75 + i * .13, .45), '#b89068')
        for q in (-1, 1):
            k.box('metal', (.06, .5, .45), (x + q, 2.95, 0), '#3a3e42')
    for x in (-7.3, 7.3):
        k['metal'].lathe([(0, 0), (.2, 0), (.25, .75), (.27, .77), (.23, .78), (.2, .7), (0, .7)], Matrix.Translation((x, 3.0, 0)), rgb('#5a6468'), 18)
    k.box('metal', (1.1, .7, 1.9), (-14.8, 3.0, 0), '#b8322c'), k['glow'].box((.75, .02, 1.05), (-14.9, 2.64, 1.2), col=shade('#ffd8c0', 1.4)), k.box('metal', (1.1, .7, 1.9), (14.8, 3.0, 0), '#2a5a94'), k['glow'].box((.75, .02, 1.05), (14.7, 2.64, 1.2), col=shade('#c0e0ff', 1.4))
    # the train: comes and goes in the game
    t = K()
    L, y, z0 = 16, 5.95, -1.05
    for c in (-1, 0, 1):
        x = c * (L + .5)
        t.box('metal', (L, 2.5, .5), (x, y, z0 + .55), '#3a3e44')
        for a, b, w in ((z0 + 1.05, 1.0, L), (z0 + 2.95, .75, L)):
            t.box('plain', (w, 2.7, b), (x, y, a), '#c8ccce', a=.5)
        t.box('plain', (L, 2.72, .16), (x, y, z0 + 1.62), '#b8342c'), t.box('metal', (L - .1, 2.3, .3), (x, y, z0 + 3.68), '#8a8e92')
        for i in range(8):                          # doors and windows
            px = x - L / 2 + 1 + i * 2
            door = i % 3 == 1
            t.box('plain', (.16, 2.7, .95), (px - 1, y, z0 + 2.02), '#c8ccce', a=.5)
            t.card('window', 1.84, .93, (px, y - 1.33, z0 + 2.48), (.51, .80, .74, .985), '#ffffff', k=1.0)
            for q in ((-.62, .5, .62) if not door else (-.72, .72)):       # who sits inside
                if R.random() < .7:
                    t['plain'].ball(.13, (px + q, y - 1.335, z0 + 2.33), (.85, .06, 1.1), rgb('#20262c'), 10), t['plain'].ball(.24, (px + q, y - 1.335, z0 + 2.02), (1, .04, .7), rgb('#20262c'), 12)
            t.box('plain', (1.9, .02, .05), (px, y - 1.345, z0 + 1.98), '#9aa0a4')
            if door:
                for q in (-.5, 0, .5):
                    t.box('plain', (.03, .03, 2.0), (px + q, y - 1.36, z0 + 1.1), '#4a4e54')
            t.box('glow', (1.4, .1, .03), (px, y - .7, z0 + 2.9), '#ffffff')
        for q in (-5.5, 5.5):
            for i in (-.9, .9):
                t['metal'].cone(.42, .42, .12, (x + q + i, y - 1.0, z0 + .4), (math.pi / 2, 0, 0), rgb('#6a6058', .7), 18)
    export('metro', {'': k, 'train': t}, ao=1.4)


for n in sys.argv[1:] or ['yard', 'market', 'harbour', 'metro']:
    lib.reset(3)
    R.seed(4)
    globals()[n]()
