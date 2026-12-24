"""The places to fight: python places.py yard market ... (or no name for all). Writes ../models/place_<name>.glb"""
import math
import sys

import lib
from kit import K, R, export, shade
from lib import V, Matrix, noise, rgb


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


def towers(k, spec, y, x0, x1, zmin, zmax, col, lit, win, glow, seed, base=-30, w=(7, 14), roofs=False, mat='plain', dark=0):
    """houses seen from high above the street: they start far below"""
    r = R.__class__(seed)
    x = x0
    while x < x1:
        ww, h, d = r.uniform(*w), r.uniform(zmin, zmax), r.uniform(5, 9)
        c = shade(col, r.uniform(.7, 1.25))
        k[mat].box((ww, d, h - base), (x + ww / 2, y + d / 2, (h + base) / 2), col=c)
        if roofs:
            k['plain'].box((ww + .3, .3, .5), (x + ww / 2, y, h + .1), col=shade(c, 1.2))
            if r.random() < .6:
                tx, tz = x + ww * r.uniform(.3, .7), r.uniform(1.4, 2.2)
                k['plain'].lathe([(0, h + tz), (1.0, h + tz), (1.0, h + tz + 2), (0, h + tz + 3)], Matrix.Translation((tx, y + 2.5, 0)), shade(c, .7), 12, False)
                for q in (-.7, .7):
                    for e in (-.7, .7):
                        k.rod('plain', (tx + q, y + 2.5 + e, h), (tx + q, y + 2.5 + e, h + tz), .08, '#2a2622', 4)
        if r.random() < .35:
            k.rod('plain', (x + ww * .5, y + 1, h), (x + ww * .5, y + 1, h + r.uniform(2, 6)), .07, '#26262a', 4)
        nx, nz = max(2, int(ww / spec[0])), int((h - max(base, -14)) / spec[1])
        for i in range(nx):
            for j in range(1, nz):
                on = r.random() < lit
                if on or (dark and h - j * spec[1] > -5):
                    px, pz = x + (i + .5) * ww / nx, h - j * spec[1]
                    a, b = spec[0] * .2, spec[1] * .22
                    if not on:
                        k['plain'].box((a * 2, .06, b * 2), (px, y, pz), col=rgb('#2a2230', .5)), k['plain'].box((a * 2.5, .16, .1), (px, y, pz - b), col=shade(c, 1.15))
                        continue
                    k['glow'].quad([(px - a, y - .04, pz - b), (px + a, y - .04, pz - b), (px + a, y - .04, pz + b), (px - a, y - .04, pz + b)], shade(win if r.random() < .8 else '#bfe0ff', glow * r.uniform(.3, 1)))
        x += ww + r.uniform(-.5, 2.5)


def roof():
    """high over the old town, the sun goes down behind the water towers"""
    k = K()
    k.ground(-20, 20, -7, 7.6, '#c9b8ac', (56, 22))
    for i in range(9):                                      # strips of roofing felt
        k.box('plain', (.05, 14.6, .008), (-16 + i * 4, .3, .001), '#4a423e')
    # low wall around the roof
    k.box('brick', (40, .34, .72), (0, 7.75, 0), '#d8a890'), k.box('concrete', (40.2, .5, .12), (0, 7.75, .72), '#d8ccc0')
    k.box('brick', (40, 9, 26), (0, 3.6, -26.3), '#b08a78')
    # the way up: a small house with a door
    k.box('brick', (4.0, 3.0, 3.1), (9.4, 7.0, 0), '#d09a80'), k.box('concrete', (4.3, 3.3, .2), (9.4, 7.0, 3.1), '#c8bcb0')
    k.box('metal', (1.0, .1, 2.1), (8.6, 5.47, 0), '#4a6a78'), k.box('plain', (.06, .06, .18), (8.98, 5.4, 1.0), '#c8b89a', a=.8), k['glow'].ball(.1, (8.6, 5.36, 2.42), col=shade('#ffc880', 2.4))
    k.decal(0, 1.7, (10.2, 5.47, 1.4)), k.decal(4, .8, (7.75, 5.46, 1.5))
    k.rod('metal', (11.6, 6.4, 3.3), (11.6, 6.4, 7.6), .05, '#6a6a6c', 8)
    for i in range(5):
        k.rod('metal', (11.6 - .8 + i * .1, 6.4, 7.4 - i * .4), (11.6 + .8 - i * .1, 6.4, 7.4 - i * .4), .018, '#8a8a8c', 5)
    # water tower
    x, y = -8.6, 9.8
    for i in (-1, 1):
        for j in (-1, 1):
            k.rod('metal', (x + i * 1.6, y + j * 1.6, -1), (x + i * 1.35, y + j * 1.35, 3.6), .1, '#4a3a34', 8)
        k.rod('metal', (x - 1.5, y + i * 1.5, .6), (x + 1.4, y + i * 1.4, 3.4), .045, '#4a3a34', 6), k.rod('metal', (x + 1.5, y + i * 1.5, .6), (x - 1.4, y + i * 1.4, 3.4), .045, '#4a3a34', 6)
    k.box('wood', (3.9, 3.9, .16), (x, y, 3.6), '#8a6a50')
    k['wood'].lathe([(0, 3.76), (1.85, 3.76), (1.8, 7.2), (0, 7.2)], Matrix.Translation((x, y, 0)), rgb('#c08a62'), 26)
    k['metal'].lathe([(2.0, 7.15), (0.02, 8.5)], Matrix.Translation((x, y, 0)), rgb('#6a5a52'), 26)
    for z in (4.1, 4.9, 5.7, 6.5):
        k.pipe('metal', [(x + math.cos(i / 24 * 6.283) * 1.86, y + math.sin(i / 24 * 6.283) * 1.86, z) for i in range(25)], .025, '#3a3230', 4)
    # sign on a frame, letters with light
    for i in range(7):
        q = -3.6 + i * 1.55
        k.rod('metal', (q, 9.0, -1), (q, 9.0, 4.0), .05, '#3a3432', 6), k.rod('metal', (q, 9.0, 3.6), (q, 10.6, -1), .04, '#3a3432', 6)
    for z in (1.6, 2.7, 3.9):
        k.rod('metal', (-3.9, 9.0, z), (6.0, 9.0, z), .045, '#3a3432', 6)
    k.text('HOTEL PARADISO', 1.15, (1.05, 8.86, 3.2), '#ff3a4a', 1.5, depth=.05), k.text('ROOMS   RADIO   ROOF', .42, (1.05, 8.88, 2.15), '#ffd89a', 1.3, depth=.03)
    # laundry
    for x0, x1, yy, z in ((-6.4, -1.4, 6.9, 2.35),):
        k.rod('metal', (x0, yy, 0), (x0, yy, 2.5), .04, '#5a5a5c', 8), k.rod('metal', (x1, yy, 0), (x1, yy, 2.5), .04, '#5a5a5c', 8), k.cable((x0, yy, z), (x1, yy, z), .05, .008)
        for i, (w, h, c) in enumerate(((.8, .95, '#e8e2d4'), (.55, .7, '#d8552f'), (1.3, 1.05, '#f0e8dc'), (.6, .8, '#3f7a8a'), (.7, .7, '#e8b23a'))):
            cloth(k, x0 + .55 + i * .98, yy, z - .03, w, h, c, .04)
    # bulbs over the roof
    for a, b in (((-10, 6.6, 3.9), (-3, 7.4, 4.5)), ((-3, 7.4, 4.5), (3.6, 7.4, 4.5)), ((3.6, 7.4, 4.5), (9.4, 5.6, 3.6))):
        k.bulbs(a, b, 11, .45, k=1.9)
    for x, y, z in ((-3, 7.4, 4.5), (3.6, 7.4, 4.5), (-10, 6.6, 3.9)):
        k.rod('metal', (x, y, 0), (x, y, z), .035, '#3a3432', 6)
    # music: drums, a berimbau, a box with a loud voice
    for x, y, h, r, c in ((3.0, 6.5, 1.0, .2, '#b8542a'), (3.55, 6.65, .92, .23, '#d8a23a'), (4.15, 6.45, .74, .25, '#3f7a5a')):
        k['wood'].lathe([(r * .7, 0), (r * 1.05, h * .5), (r, h), (0, h)], Matrix.Translation((x, y, 0)), rgb(c), 18), k['plain'].lathe([(0, h + .015), (r * .95, h + .015), (r * 1.04, h - .01), (r * 1.04, h - .07)], Matrix.Translation((x, y, 0)), rgb('#e8dcc4'), 18)
    k.box('plain', (1.0, .3, .46), (.6, 6.9, .6), '#26262a'), k.crate(.6, 6.95, 0, 1.0, .6, .6, '#a88a64')
    for q in (-.3, .3):
        k['plain'].cone(.17, .17, .03, (.6 + q, 6.74, .8), (math.pi / 2, 0, 0), rgb('#5a5a60', .5), 18), k['plain'].cone(.07, .03, .03, (.6 + q, 6.72, .8), (math.pi / 2, 0, 0), rgb('#18181a'), 12)
    k.pipe('metal', [(.2, 6.9, 1.06), (.3, 6.9, 1.2), (.9, 6.9, 1.2), (1.0, 6.9, 1.06)], .018, '#9a9a9c', 6)
    # pipes, fans, plants, chairs
    for x, y in ((-12.2, 6.4), (13.2, 5.6)):
        k.box('metal', (2.4, 1.6, 1.3), (x, y, .2), '#b8b4ac')
        for q in (-.6, .6):
            k['plain'].cone(.42, .42, .04, (x + q, y - .81, .85), (math.pi / 2, 0, 0), rgb('#2a2a2c', .3), 20)
            for a in range(4):
                k['plain'].box((.1, .02, .74), (x + q, y - .84, .85), (0, a * .785, 0), rgb('#8a8680', .4))
    k.pipe('metal', [(-15, 7.2, .35), (-7.2, 7.2, .35), (-7.0, 7.2, .1)], .12, '#a89a90', 10)
    for x, y, r in ((-6.9, 6.9, .16), (6.4, 7.0, .2), (5.7, 7.2, .14)):
        k['metal'].lathe([(r, 0), (r, .9), (r * 1.6, .95), (r * 1.6, 1.05), (0, 1.2)], Matrix.Translation((x, y, 0)), rgb('#8a8078'), 14)
    for x, y, s in ((7.0, 5.9, 1), (-.7, 7.2, 2), (11.9, 5.2, 3)):
        k['plain'].lathe([(.2, 0), (.27, .42), (.3, .42), (.3, .47), (0, .44)], Matrix.Translation((x, y, 0)), rgb('#b8603a'), 14)
        for i in range(16):
            a, t = i * 2.4, .4 + .6 * R.random()
            p, q = V((x, y, .45)), V((x + math.cos(a) * .45 * t, y + math.sin(a) * .45 * t, .75 + .55 * R.random()))
            sd = V((-math.sin(a), math.cos(a), 0)) * .06
            k['leaf'].quad([p, (p + q) / 2 + sd + V((0, 0, .12)), q, (p + q) / 2 - sd + V((0, 0, .12))], rgb(R.choice(['#4f7a3a', '#6a8a3a', '#3f6a3a'])))
    # the city below
    towers(k, (1.5, 2.1), 19, -40, 40, -4, .6, '#e8b8a0', .12, '#ffc070', .9, 3, roofs=True, mat='brick', dark=1), towers(k, (1.8, 2.4), 40, -70, 70, -3, 4.5, '#8a5248', .16, '#ffc070', .8, 5, w=(8, 16), roofs=True)
    towers(k, (2.4, 3.2), 76, -120, 120, 0, 13, '#a8685a', .1, '#ffd090', .6, 9, w=(8, 18)), towers(k, (9, 9), 130, -200, 200, 2, 24, '#cc8268', 0, '#ffd090', .6, 12, w=(12, 26))
    k['glow'].cone(11, 11, .1, (-19, 190, 21), (math.pi / 2, 0, 0), shade('#ffc070', 3.4), 48)
    export('roof', {'': k})


def car(k, x, y, col, yaw=0.0, kind=0, on=0.0):
    """a parked car, 4.4 m long. Its side is drawn as a line and then stretched over the width"""
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(yaw, 4, 'Z')
    P = [[(-2.12, .34), (-2.2, .62), (-2.12, .92), (-1.45, 1.0), (-.95, 1.44), (.45, 1.46), (1.15, 1.0), (2.0, .86), (2.2, .64), (2.16, .34)],
         [(-2.1, .36), (-2.18, .7), (-2.12, 1.08), (-1.95, 1.62), (-1.7, 1.72), (.4, 1.7), (1.15, 1.14), (2.0, .98), (2.16, .7), (2.12, .36)]][kind]
    b, c, dark = k['plain'], rgb(col, .35), rgb('#0c0e12', .55)
    half = lambda z: .9 - max(0, z - .95) * .36
    N = len(P)
    L, Q = [[b.bm.verts.new(M @ V((px, s * half(z), z))) for px, z in P] for s in (-1, 1)]
    def face(vs, co):
        f = b.bm.faces.new(vs)
        for lp in f.loops:
            lp[b.c] = co
    face(L, c), face(Q[::-1], c)
    glass_ = (3, 5) if kind == 0 else (2, 5)
    for i in range(N):
        j = (i + 1) % N
        face([L[i], Q[i], Q[j], L[j]], dark if i in glass_ else c)
    # side windows, doors, bumpers, lights, wheels
    for s in (-1, 1):
        w = [(-1.28, 1.03), (-.88, 1.38), (.38, 1.39), (.93, 1.03)] if kind == 0 else [(-1.95, 1.16), (-1.82, 1.58), (.33, 1.6), (.9, 1.16)]
        vs = [b.bm.verts.new(M @ V((px, s * (half(z) + .012), z))) for px, z in w]
        vb = [b.bm.verts.new(M @ V((px, s * (half(z) - .05), z))) for px, z in w]
        face(vs, dark), face(vb[::-1], dark)
        for i in range(4):
            face([vs[i], vb[i], vb[(i + 1) % 4], vs[(i + 1) % 4]], dark)
        b.box((.06, .03, .42), (-.25, s * (half(1.2) + .012), 1.22 if kind == 0 else 1.38), (s * .33, 0, 0), c, M)
        for px in (-1.05, .2, 1.0):
            b.box((.012, .012, .52), (px, s * .902, .68), col=shade(col, .3), M=M)
        for px in (-.75, .45):
            b.box((.16, .03, .03), (px, s * .91, .86), col=rgb('#a8aaac', .7), M=M)
        b.box((.16, .22, .13), (.85, s * 1.0, 1.05), col=c, M=M)
        for px in (-1.35, 1.38):
            for r, d, cc in ((.35, .24, rgb('#101012')), (.22, .26, rgb('#8a8c90', .8)), (.07, .28, rgb('#2a2a2c', .5))):
                b.cone(r, r, d, (px, s * .8, .35), (math.pi / 2, 0, 0), cc, 20, M)
            b.cone(.42, .42, .06, (px, s * .885, .38), (math.pi / 2, 0, 0), rgb('#08080a'), 20, M)
        for px, cc, kk in ((2.19, '#fff0d0', 4.6 * on), (-2.18, '#ff2010', 2.4 * on)):
            (k['glow'] if on else b).box((.05, .36, .13), (px, s * .62, .7 if px > 0 else .8), col=shade(cc, kk) if on else rgb('#c8ccd0' if px > 0 else '#7a1410', .3), M=M)
    for px in (-2.16, 2.14):
        b.box((.12, 1.82, .2), (px, 0, .42), col=shade(col, .55), M=M)
    b.box((.02, .46, .11), (2.22, 0, .5), col=rgb('#d8d8d0'), M=M), b.box((4.0, 1.6, .2), (0, 0, .3), col=rgb('#0a0a0c'), M=M)


def park():
    """Car Park 7, long after closing, and it rains"""
    k = K()
    k.ground(-24, 24, -7, 13.2, '#8f959c', (60, 26))
    white, yel = '#c8ccc8', '#c8a23a'
    for i in range(13):
        k.box('plain', (.1, 4.6, .01), (-16.2 + i * 2.7, 7.6, .002), white)
    k.box('plain', (44, .12, .01), (0, 3.5, .002), yel)
    for q in (-3.4, 3.2):                                    # arrows
        k.box('plain', (1.7, .16, .01), (q, -1.4, .002), white), k['plain'].quad([(q + .8, -1.75, .008), (q + 1.5, -1.4, .008), (q + .8, -1.05, .008)], rgb(white))
    # the house: floors on columns, the lowest one is open
    for f in range(4):
        z = 3.1 + f * 3.0
        k.box('concrete', (44, 8.6, .42), (0, 9.0, z), '#b4b8bc')
        k.box('concrete', (44, .22, 1.0), (0, 4.75, z + .42), '#c4c6c8' if f % 2 else '#b0b4b8')
        for i in range(9):
            for y in (5.1, 12.6):
                k.box('concrete', (.5, .5, 2.6), (-21.6 + i * 5.4, y, z + .42), '#a8acb0')
            if f < 3:
                on = R.random() < .75
                k.box('glow', (1.9, .12, .04), (-18.9 + i * 5.4, 7.0, z + 2.93), shade('#d8f0ff', 1.5 if on else .03)), k.box('plain', (2.0, .2, .05), (-18.9 + i * 5.4, 7.0, z + 2.96), '#5a5e62')
    for i in range(9):
        x = -21.6 + i * 5.4
        k.box('concrete', (.5, .5, 3.1), (x, 5.1, 0), '#b8bcc0'), k.box('concrete', (.5, .5, 3.1), (x, 12.6, 0), '#8a8e92')
        for j in range(4):
            k.box('plain', (.53, .53, .16), (x, 5.1, .12 + j * .32), yel if j % 2 else '#1c1c1e')
        if i < 8:
            on = i not in (1, 5)
            for y in (6.6, 10.4):
                k.box('plain', (2.2, .22, .06), (x + 2.7, y, 3.03), '#6a6e72'), k.box('glow', (2.0, .12, .04), (x + 2.7, y, 2.985), shade('#d8f2ff', 2.4 if on else .05))
    k.box('concrete', (44, .3, 3.1), (0, 13.1, 0), '#7f878c')
    k.box('plain', (44, .02, .5), (0, 12.94, 1.1), '#b8902c')
    # sign, exit, ramp
    k.box('metal', (2.3, .3, 2.3), (-5.2, 4.5, 4.1), '#1a3f8a'), k.text('P', 1.9, (-5.2, 4.3, 5.22), '#ffffff', 1.7, depth=.04)
    k.text('CAR PARK 7', 1.0, (.7, 4.55, 5.3), '#ff3a30', 1.8, tube=.03), k.text('OPEN 24 H', .5, (1.2, 4.6, 4.45), '#ffd890', 1.3, depth=.02)
    k.box('metal', (1.5, .1, .5), (8.1, 5.0, 2.45), '#1a5a34'), k.text('EXIT', .34, (8.1, 4.93, 2.7), '#d8ffe0', 1.6, depth=.01)
    # barrier and ticket machine
    k.box('metal', (.4, .4, 1.1), (5.4, 4.2, 0), '#d8a82a'), k.box('metal', (.45, .4, 1.4), (4.6, 4.3, 0), '#c8ccd0'), k.box('glow', (.26, .03, .16), (4.6, 4.08, 1.05), shade('#50d0ff', 1.2))
    for i in range(9):
        k['plain'].box((.44, .06, .11), (5.6 + i * .36, 4.2, 1.0 + i * .25), (0, -.6, 0), rgb('#d8d8d4' if i % 2 else '#c0261c'))
    # cars
    car(k, -10.0, 7.4, '#8a1f1f', math.pi / 2 + .02), car(k, -7.3, 7.6, '#2a3f5a', -math.pi / 2, 1), car(k, -1.9, 7.5, '#c8cacc', -math.pi / 2, 0, 1.0), car(k, 3.5, 7.7, '#26282c', math.pi / 2 - .03, 1), car(k, 11.6, 7.5, '#c8902a', -math.pi / 2), car(k, 14.3, 7.6, '#4a5a52', math.pi / 2, 1), car(k, -15.4, 7.6, '#d8d8d4', -math.pi / 2, 1)
    car(k, -12.2, 3.0, '#1f4a42', .12)
    # paint, trolleys, bins, cones
    k.decal(0, 1.0, (.0, 4.62, 4.0)), k.decal(12, 1.6, (-16.2, 4.62, 4.0)), k.decal(3, 1.8, (13.5, 4.62, 4.0)), k.decal(6, .9, (10.8, 4.83, 1.6)), k.decal(4, .9, (-.0, 4.83, 1.7)), k.decal(7, .5, (5.4, 4.83, 1.65))
    for i, (x, y, a) in enumerate(((7.0, 4.0, .3), (7.5, 4.15, .35), (-9.1, 4.3, 1.9))):
        M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, 'Z')
        t = lambda p, q, r=.013: k['plain'].tube(M @ V(p), M @ V(q), r, None, rgb('#b0b4b8', .8), 5)
        for z, w, l in ((.5, .22, .38), (.95, .28, .46)):
            for s in (-1, 1):
                t((-l, s * w, z), (l, s * w, z)), t((s * l, -w, z), (s * l, w, z))
        for n in range(8):
            u = -1 + n / 3.5
            for s in (-1, 1):
                t((u * .38, s * .22, .5), (u * .46, s * .28, .95), .007)
            t((u * .38, -.22, .5), (u * .38, .22, .5), .007)
        for s in (-1, 1):
            for e in (-1, 1):
                t((s * .34, e * .2, .5), (s * .4, e * .2, .1)), k['plain'].cone(.06, .06, .04, (s * .4, e * .2, .06), (math.pi / 2, 0, 0), rgb('#18181a'), 8, M)
        t((-.46, -.28, .95), (-.62, -.28, 1.06)), t((-.46, .28, .95), (-.62, .28, 1.06)), t((-.62, -.28, 1.06), (-.62, .28, 1.06), .02)
    for x, y in ((-6.2, 4.0), (9.5, 3.9), (10.1, 4.1)):
        cone(k, x, y)
    k.bin(-4.9, 5.6, '#3a5a4a'), k.bag(-4.0, 5.1), k.bag(-3.8, 5.5, .26, '#26282c')
    for x in (-13.4, 13.0):
        k.lamp(x, 4.0, 7.2, 1.4, light='#ffc070', k=4)
    k.skyline(30, -60, 60, 14, 30, '#161b26', .3, .5), k.skyline(60, -110, 110, 24, 52, '#1a2030', .22, .4, seed=7)
    export('park', {'': k}, ao=1.8)


def cone(k, x, y, z=0):
    k['plain'].box((.36, .36, .03), (x, y, z + .015), col=rgb('#c8421c'))
    for a, b, r, q, c in ((0, .2, .15, .115, '#e0501c'), (.2, .32, .115, .09, '#e8e8e0'), (.32, .44, .09, .067, '#e0501c'), (.44, .54, .067, .048, '#e8e8e0'), (.54, .66, .048, .025, '#e0501c')):
        k['plain'].tube((x, y, z + a), (x, y, z + b), r, q, rgb(c), 14)


def beam(k, p, q, s, col):
    """a steel beam with the shape of an H"""
    p, q = V(p), V(q)
    d = q - p
    M = Matrix.Translation((p + q) / 2) @ d.to_track_quat('X', 'Z').to_matrix().to_4x4()
    b = k['metal']
    b.box((d.length, s, s * .14), (0, 0, s * .43), col=rgb(col), M=M), b.box((d.length, s, s * .14), (0, 0, -s * .43), col=rgb(col), M=M), b.box((d.length, s * .12, s * .74), (0, 0, 0), col=rgb(col), M=M)


def site():
    """a tower that is not finished yet, a clear morning"""
    k = K()
    k.ground(-24, 24, -7, 14, '#d8bf9a', (60, 26))
    red = '#b8482a'
    # tracks in the sand, boards
    for y in (-2.2, -1.7, 3.0, 3.5):
        for i in range(90):
            k['plain'].box((.24, .3, .006), (-20 + i * .45, y + .05 * math.sin(i), .001), (0, 0, .4 if i % 2 else -.4), rgb('#7a6448'))
    # steel frame
    for f in range(4):
        z = 3.6 + f * 3.5
        for y in (7.4, 12.4):
            for i in range(6):
                x = -10.5 + i * 4.2
                if f < 3 or i in (1, 2, 3):
                    beam(k, (x, y, z - 3.6 if f == 0 else z - 3.5), (x, y, z), .34, red)
            n = 5 if f < 3 else 3
            beam(k, (-10.7 if f < 3 else -6.3, y, z), (-10.5 + 4.2 * n + .2 if f < 3 else 2.2, y, z), .34, red)
        for i in range(6):
            if f < 3 or i in (1, 2, 3):
                beam(k, (-10.5 + i * 4.2, 7.4, z), (-10.5 + i * 4.2, 12.4, z), .3, red)
        if f < 2:
            w = 21.4 if f == 0 else 12.8
            k.box('concrete', (w, 5.6, .24), (0 if f == 0 else -4.3, 9.9, z + .17), '#c4beb2'), k.box('corr', (w, 5.4, .05), (0 if f == 0 else -4.3, 9.9, z + .12), '#9aa0a4')
    for a, b in (((-10.5, 7.3, 0), (-6.3, 7.3, 3.5)), ((-6.3, 7.3, 0), (-10.5, 7.3, 3.5)), ((6.3, 7.3, 3.8), (10.5, 7.3, 7.0)), ((10.5, 7.3, 3.8), (6.3, 7.3, 7.0))):
        k.rod('metal', a, b, .06, red, 8)
    # iron rods look out of the concrete
    for i in range(26):
        x = -10 + i * .8 + R.uniform(-.1, .1)
        k.rod('metal', (x, 7.3, 3.9), (x + R.uniform(-.06, .06), 7.3, 4.7 + R.random() * .3), .014, '#8a4a30', 4)
    # scaffold
    def scaf(x0, n, y, fl):
        for i in range(n + 1):
            for e in (0, .9):
                k.rod('metal', (x0 + i * 2.2, y + e, 0), (x0 + i * 2.2, y + e, fl * 2.05 + 1.1), .028, '#c8ccd0', 7, .5)
        for f in range(1, fl + 1):
            z = f * 2.05
            for q in range(3):
                k.box('wood', (n * 2.2 + .3, .27, .045), (x0 + n * 1.1, y + .15 + q * .3, z), '#d8b07a')
            for h in (.5, 1.0):
                k.rod('metal', (x0 - .1, y, z + h), (x0 + n * 2.2 + .1, y, z + h), .024, '#c8ccd0', 6, .5)
            for i in range(n):
                k.rod('metal', (x0 + i * 2.2, y, z - 2.0), (x0 + i * 2.2 + 2.2, y, z), .02, '#c8ccd0', 5, .5)
    scaf(3.9, 3, 6.3, 3), scaf(-15.4, 2, 6.2, 2)
    cloth(k, 7.2, 6.24, 6.2, 6.4, 1.9, '#3f8a5a', .05, 8)
    # crane with a load
    c = '#e0a820'
    for i in (-1, 1):
        for j in (-1, 1):
            k.rod('metal', (-17 + i * .8, 20 + j * .8, 0), (-17 + i * .8, 20 + j * .8, 24), .1, c, 6)
    for t in range(12):
        z = t * 2
        for s in (-1, 1):
            k.rod('metal', (-17 - .8, 20 + s * .8, z), (-17 + .8, 20 + s * .8, z + 2), .05, c, 5), k.rod('metal', (-17 + s * .8, 19.2, z), (-17 + s * .8, 20.8, z + 2), .05, c, 5)
    for s in (-.7, .7):
        k.rod('metal', (-25, 20 + s, 24), (18, 20 + s, 24), .1, c, 6)
    k.rod('metal', (-25, 20, 25.5), (16, 20, 25.5), .1, c, 6), k.box('plaster', (1.8, 1.8, 2.2), (-15, 19.2, 21.6), '#e8e4d8'), k.box('concrete', (3, 1.6, 2.2), (-24, 20, 22.3), '#a8a49a')
    for i in range(21):
        x = -25 + i * 2
        k.rod('metal', (x, 20.7, 24), (x + 1, 20, 25.5), .045, c, 4), k.rod('metal', (x + 1, 20, 25.5), (x + 2, 19.3, 24), .045, c, 4)
    k.rod('plain', (1.6, 20, 24), (1.6, 20, 17.0), .03, '#26262a', 4), beam(k, (-1.4, 20, 15.2), (4.6, 20, 15.2), .5, red)
    for q in (-1, 4.2):
        k.rod('plain', (1.6, 20, 17), (q, 20, 15.4), .025, '#26262a', 4)
    # digger
    o = V((-10.4, 5.3, 0))
    y_ = '#e0a01c'
    for s in (-.75, .75):
        k['plain'].box((2.5, .45, .36), o + V((0, s, .42)), col=rgb('#1c1c1e'))
        for q in (-1.25, 1.25):
            k['plain'].cone(.36, .36, .45, o + V((q, s, .42)), (math.pi / 2, 0, 0), rgb('#1c1c1e'), 16)
        for i in range(4):
            k['plain'].cone(.15, .15, .5, o + V((-.95 + i * .63, s, .36)), (math.pi / 2, 0, 0), rgb('#5a5a5c', .5), 12)
    k['metal'].box((2.3, 1.7, .55), o + V((-.1, 0, 1.12)), col=rgb(y_)), k['metal'].box((1.0, 1.7, .7), o + V((-.9, 0, 1.6)), col=rgb(y_)), k['metal'].box((1.05, .85, 1.25), o + V((.35, -.4, 1.95)), col=rgb(y_)), k['plain'].box((.85, .87, .75), o + V((.4, -.4, 2.1)), col=rgb('#12161a', .6)), k['plain'].box((1.07, .7, .75), o + V((.35, -.4, 2.1)), col=rgb('#12161a', .6))
    arm = [o + V((.7, .35, 1.4)), o + V((2.0, .35, 3.3)), o + V((3.3, .35, 2.7)), o + V((3.5, .35, 1.2))]
    for a, b, w in zip(arm, arm[1:], (.36, .3, .24)):
        beam(k, a, b, w, y_)
    k['metal'].path([arm[3], arm[3] + V((.1, 0, -.45)), arm[3] + V((-.35, 0, -.8)), arm[3] + V((-.75, 0, -.55))], .24, rgb('#4a4a4c'), 6, 1.9)
    k.rod('metal', o + V((1.0, .35, 1.3)), o + V((1.7, .35, 2.7)), .05, '#c8ccd0', 8, .8)
    # bricks, sacks, pipes, sand, mixer
    for x, y in ((3.0, 5.4), (-2.9, 6.2)):
        k.box('wood', (1.1, .9, .12), (x, y, 0), '#b89a70'), k.box('brick', (1.0, .8, .75), (x, y, .12), '#ffd8c4')
    for i in range(9):
        k['plain'].ball(.33, (-1.5 + (i % 3) * .55, 6.3 + (i // 6) * .1, .12 + (i // 3) * .2), (1, .7, .38), rgb('#c8c0ac'), 10)
    for j in range(3):
        for i in range(5 - j):
            k['metal'].tube((8.8, 4.7 + i * .34 + j * .17, .17 + j * .29), (13.4, 4.7 + i * .34 + j * .17, .17 + j * .29), .165, None, rgb('#8a9498'), 12)
    k['plain'].ico(1.7, (-12.6, 5.2, 0), 4, rgb('#d8b480'), fn=lambda p: V((p.x, p.y * .75, max(-.1, p.z) * .62)) * (1 + .1 * math.sin(p.x * 5) * math.sin(p.y * 4)))
    M = Matrix.Translation((1.2, 5.9, .95)) @ Matrix.Rotation(.9, 4, 'Y')
    k['metal'].lathe([(0, -.5), (.32, -.45), (.45, -.05), (.44, .2), (.24, .55), (.2, .55), (.38, .2)], M, rgb('#d86a28'), 20)
    for s in (-1, 1):
        k.rod('metal', (1.2, 5.9 + s * .5, .95), (.85, 5.9 + s * .5, 0), .035, '#4a4a4c', 6), k.rod('metal', (1.2, 5.9 + s * .5, .95), (1.6, 5.9 + s * .5, 0), .035, '#4a4a4c', 6)
    # small blue house, fence of boards
    k.box('plain', (1.15, 1.15, 2.2), (12.3, 7.4, 0), '#2a6ab0'), k.box('plain', (1.25, 1.25, .12), (12.3, 7.4, 2.2), '#d8dce0'), k.box('plain', (.8, .04, 1.9), (12.3, 6.81, .12), '#3f86d0'), k.decal(7, .5, (12.3, 6.77, 1.4))
    for i in range(40):
        k.box('wood', (1.17, .05, 2.3), (-23.4 + i * 1.2, 13.6, 0), '#3f7a9a' if i % 7 else '#b89a70')
    for i, (d, x) in enumerate(((0, -4.2), (12, -9.0), (3, 1.6), (6, 4.4), (6, 5.6), (4, 9.2), (1, 14))):
        k.decal(d, 1.0 if d in (4, 6) else 2.0, (x, 13.55, 1.2))
    k.box('plaster', (3.4, .06, 1.7), (-3.9, 7.1, 1.2), '#e8e4d8'), k.text('CITY TOWER II', .34, (-3.9, 7.06, 2.45), '#26262a', mat='plain', depth=.01), k.text('A GIFT OF THE MAYOR\nTO THE MAYOR', .22, (-3.9, 7.06, 1.8), '#b8261c', mat='plain', depth=.01)
    for q in (-1.4, 1.4):
        k.rod('wood', (-3.9 + q, 7.15, 0), (-3.9 + q, 7.15, 2.9), .05, '#a88a64', 6)
    for x, y in ((-4.9, 4.3), (4.6, 4.6), (5.2, 4.4), (8.2, 4.2)):
        cone(k, x, y)
    for x in (-10.6, 6.8):
        for s in (-.8, .8):
            k.box('wood', (.07, .5, 1.0), (x + s, 4.5, 0), '#d8d4c8')
        for z in (.45, .8):
            for i in range(6):
                k.box('plain', (.31, .04, .18), (x - .78 + i * .31, 4.4, z), '#d8d8d4' if i % 2 else '#c0261c')
    k.cable((-10.5, 7.3, 3.4), (-3, 7.3, 3.4), .3)
    towers(k, (1.9, 2.6), 46, -90, 90, 6, 15, '#b0a698', 0, '#ffffff', .5, 2, base=0, dark=1, w=(8, 15)), towers(k, (9, 9), 95, -150, 150, 14, 36, '#a8b4c0', 0, '#ffffff', .5, 5, base=0, w=(10, 20))
    export('site', {'': k})


def tower():
    """the top of City Tower: marble, gold and all the lights of the city"""
    k = K()
    gold = lambda q=1: shade(rgb('#d8a840', .95), q)
    k.ground(-20, 20, -7, 4.6, '#d8d2ca', (50, 20)), k.box('slab', (40, .4, .3), (0, 4.8, -.3), '#e8e2d8')
    for x in range(-9, 10):
        k['plain'].box((.03, 11.4, .008), (x * 2 + 1, -1.2, .003), col=gold(.8))
    for y in (-5, -3, -1, 1, 3):
        k['plain'].box((40, .03, .008), (0, y, .003), col=gold(.8))
    for i in range(40):                                      # a golden ring in the floor
        a, b = i / 40 * 6.283, (i + 1) / 40 * 6.283
        for r in (2.6, 2.75):
            p, q = V((math.cos(a) * r, math.sin(a) * r * .9, .004)), V((math.cos(b) * r, math.sin(b) * r * .9, .004))
            k['plain'].box(((q - p).length + .02, .05, .008), (p + q) / 2, (0, 0, math.atan2(q.y - p.y, q.x - p.x)), gold())
    # pool with light in it, glass rail behind
    P = 3.5
    k.box('slab', (P * 2 + .7, .35, .34), (0, 5.0, 0), '#f0ece4'), k.box('slab', (.35, 4.0, .34), (-P - .15, 6.9, 0), '#f0ece4'), k.box('slab', (.35, 4.0, .34), (P + .15, 6.9, 0), '#f0ece4'), k.box('slab', (P * 2 + .7, .35, .34), (0, 8.8, 0), '#f0ece4')
    k['glow'].sheet(lambda u, v: (-P + P * 2 * u, 5.15 + 3.5 * v, .3), 40, 20, lambda u, v, p: shade('#1fb0d8', .55 + .35 * max(0, noise.noise(V((u * 22, v * 12, 1.3))) * 1.6 + noise.noise(V((u * 48, v * 26, 4))))))
    for i in range(6):
        k.box('glow', (.7, .03, .05), (-2.75 + i * 1.1, 4.815, .1), shade('#ffc870', 1.5))
    k.ground(-20, -P - .3, 4.6, 9.2, '#e8e2d8', (12, 4), .0, 'concrete'), k.ground(P + .3, 20, 4.6, 9.2, '#e8e2d8', (12, 4), .0, 'concrete')
    for i in range(27):
        x = -20.8 + i * 1.6
        k.rod('plain', (x, 9.2, 0), (x, 9.2, 1.12), .022, '#d8a840', 6, .95), k['glass'].box((1.5, .02, .95), (x + .8, 9.2, .6), col=rgb('#a8d8e8'))
    k.rod('plain', (-21, 9.2, 1.14), (21, 9.2, 1.14), .035, '#d8a840', 8, .95)
    # the house on the left: glass, warm light
    k.box('slab', (6.4, 6, .5), (-11.0, 7.2, 4.4), '#e8e2d8'), k.box('plain', (6.6, .1, .1), (-11.0, 4.15, 4.45), '#d8a840', a=.95)
    k.box('wood', (5.8, .2, 4.4), (-11.0, 9.6, 0), '#8a5a3a'), k.box('wood', (.2, 5, 4.4), (-13.9, 7.0, 0), '#8a5a3a')
    for i in range(5):
        k.rod('plain', (-13.8 + i * 1.4, 4.5, 0), (-13.8 + i * 1.4, 4.5, 4.4), .04, '#d8a840', 6, .95)
    k['glass'].box((5.6, .02, 4.3), (-11.0, 4.5, 2.2), col=rgb('#a8c8d8'))
    k.box('plain', (3.2, .3, 2.2), (-11.2, 9.3, .4), '#3a2418')
    for i in range(3):
        for j in range(9):
            k.box('plain', (.1, .1, .36 + .06 * (j % 3)), (-12.5 + j * .3, 9.1, .55 + i * .7), ['#d8b050', '#6a2a20', '#2a4a3a'][(i + j) % 3], a=.3)
    for i in range(3):
        k['glow'].ball(.2, (-12.6 + i * 1.5, 6.6, 3.3), col=shade('#ffca80', 2.6)), k.rod('plain', (-12.6 + i * 1.5, 6.6, 3.5), (-12.6 + i * 1.5, 6.6, 4.4), .01, '#d8a840', 4, .9)
    k.box('plain', (2.2, .9, .42), (-10.8, 6.6, 0), '#7a1f24'), k.box('plain', (2.2, .25, .9), (-10.8, 7.1, 0), '#7a1f24')
    k.box('plain', (1.5, .05, 1.0), (-9.8, 9.42, 2.6), '#d8a840', a=.9)
    # the golden fist
    o = V((5.1, 6.3, 0))
    k.box('slab', (1.5, 1.5, 1.0), o, '#3a3436'), k.box('plain', (1.6, 1.6, .08), o + V((0, 0, 1.0)), '#d8a840', a=.95), k.text('THE PEOPLE\nLOVE ME', .16, o + V((0, -.77, .55)), '#f0c860', mat='plain', depth=.01)
    g = k['plain']
    g.lathe([(.3, 1.08), (.34, 1.2), (.24, 1.6), (.3, 2.0)], Matrix.Translation(o), gold(), 20)
    g.ico(.42, o + V((0, 0, 2.3)), 3, gold(), fn=lambda p: V((p.x * 1.0, p.y * .8, p.z * .95)))
    for i in range(4):
        q = -.3 + i * .2
        g.path([o + V((q, -.12, 2.62)), o + V((q, -.38, 2.56)), o + V((q, -.44, 2.34)), o + V((q, -.32, 2.2))], .105, gold(), 8)
    g.path([o + V((.36, -.1, 2.1)), o + V((.24, -.42, 2.14)), o + V((-.1, -.5, 2.2))], .11, gold(), 8)
    # piano
    o = V((-5.1, 6.2, 0))
    pts = [(-.75, -.75), (.75, -.75), (.75, .1), (.5, .55), (.25, 1.0), (-.35, 1.1), (-.75, .7)]
    for z0, z1 in ((.72, 1.0), ):
        b = g.bm
        lo, hi = [b.verts.new(o + V((x, y, z0))) for x, y in pts], [b.verts.new(o + V((x, y, z1))) for x, y in pts]
        fs = [b.faces.new(lo[::-1]), b.faces.new(hi)] + [b.faces.new((lo[i], lo[(i + 1) % 7], hi[(i + 1) % 7], hi[i])) for i in range(7)]
        for f in fs:
            for lp in f.loops:
                lp[g.c] = rgb('#0c0c0e', .3)
    g.box((1.5, .05, 1.35), o + V((0, .75, 1.5)), (-.6, 0, 0), rgb('#0c0c0e', .3)), g.box((1.4, .24, .05), o + V((0, -.85, .76)), col=rgb('#e8e4d8'))
    for i in range(18):
        if i % 7 not in (2, 6):
            g.box((.035, .14, .03), o + V((-.62 + i * .073, -.8, .8)), col=rgb('#0c0c0e'))
    for x, y in ((-.6, -.5), (.6, -.5), (0, .8)):
        g.cone(.05, .03, .72, o + V((x, y, .36)), (0, 0, 0), rgb('#0c0c0e', .3), 10)
    g.box((.8, .36, .08), o + V((0, -1.45, .5)), col=rgb('#5a1a20')), g.box((.7, .3, .46), o + V((0, -1.45, .23)), col=rgb('#0c0c0e', .3))
    # fire bowls, hedges, chairs, champagne
    for x in (-3.65, 3.65):
        k.box('slab', (.6, .6, .8), (x, 4.75, 0), '#4a4446'), g.lathe([(.12, .8), (.42, 1.05), (.46, 1.1), (.4, 1.08), (0, .98)], Matrix.Translation((x, 4.75, 0)), gold(), 20)
        for i in range(9):
            a, h = i * 2.4, R.uniform(.25, .6)
            p = V((x + math.cos(a) * .2, 4.75 + math.sin(a) * .2, 1.02))
            k['glow'].path([p, p + V((-.05 * math.cos(a), 0, h * .5)), p + V((-.16 * math.cos(a), 0, h))], lambda t: .1 * (1 - t) ** .7 + .004, lambda t, q: shade('#ffd070' if t < .4 else '#ff6a1c', 2.6 - t), 6)
    for x0, n in ((-7.1, 1), (-4.6, 1), (6.1, 1), (8.4, 9)):
        for i in range(n):
            x = x0 + i * .9
            k.box('slab', (.86, .7, .5), (x, 8.4, 0), '#e8e2d8')
            for _ in range(80):
                p, a, z = V((x + R.uniform(-.42, .42), 8.4 + R.uniform(-.32, .32), .5 + R.random() * .95)), R.random() * 6.3, .08
                M = Matrix.Translation(p) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(R.uniform(-1, 1), 4, 'X')
                k['leaf'].quad([M @ V(v) for v in ((-z, 0, 0), (0, -z * .5, 0), (z, 0, 0), (0, z * .5, 0))], rgb(R.choice(['#1f4a2c', '#2f5f34', '#3f6f3a'])))
    k['slab'].cone(.45, .45, .05, (7.3, 4.6, .85), col=rgb('#e8e2d8'), n=24), g.cone(.05, .05, .84, (7.3, 4.6, .42), col=gold(), n=10), g.lathe([(.16, .88), (.2, 1.12), (.18, 1.12), (0, .95)], Matrix.Translation((7.2, 4.6, 0)), rgb('#c8ccd0', .95), 16), g.lathe([(.05, .95), (.05, 1.22), (.018, 1.32), (.018, 1.42), (0, 1.42)], Matrix.Translation((7.2, 4.6, 0)), rgb('#1c3a24', .3), 12)
    # letters on the roof, banner
    k.text('CITY TOWER', 1.25, (1.6, 12.0, 3.3), '#ffc85a', 1.7, depth=.06)
    for i in range(8):
        k.rod('metal', (-2.6 + i * 1.22, 12.1, -3), (-2.6 + i * 1.22, 12.1, 2.8), .05, '#26262a', 6)
    k.rod('metal', (-2.9, 12.1, 2.7), (6.2, 12.1, 2.7), .05, '#26262a', 6), k.rod('metal', (-2.9, 12.1, 0), (6.2, 12.1, 0), .05, '#26262a', 6)
    k.decal(6, 1.7, (-13.2, 4.46, 1.9)), k.decal(6, 1.2, (13.9, 9.16, 2.2))
    for x in (-7.3, 7.6):
        k.rod('plain', (x, 8.9, 0), (x, 8.9, 4.6), .035, '#d8a840', 8, .95), cloth(k, x + .62, 8.9, 4.5, 1.2, 2.2, '#8a1f24', .08, 2)
    # the city by night, far below
    towers(k, (1.3, 1.9), 34, -44, 44, -12, -.5, '#141826', .36, '#ffc880', .8, 4, base=-40), towers(k, (1.9, 2.6), 64, -80, 80, -10, 8, '#161c2e', .34, '#ffc880', .7, 6, base=-40, w=(9, 18)), towers(k, (3, 4), 115, -130, 130, -6, 22, '#1c2440', .3, '#ffd8a0', .6, 11, base=-40, w=(12, 26))
    export('tower', {'': k})


for n in sys.argv[1:] or ['yard', 'market', 'harbour', 'metro', 'roof', 'park', 'site', 'tower']:
    lib.reset(3)
    R.seed(4)
    globals()[n]()
