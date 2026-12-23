"""The hall of a railway station, in pieces of 10 m: back wall, platform, glass roof. The side of the camera is open. One look for each world."""
from lib import *

reset(11)
IRON, STEEL, BRASS = rgb('#3c4147', .6), rgb('#98a1a8', .8), rgb('#d9a13c', .9)
CREAM, WOOD, WOOD2, RED = rgb('#ecdcb4'), rgb('#a5744a'), rgb('#6f4a2b'), rgb('#b23a2a')
LAMP, YEL, LEAF, LEAF2 = rgb('#ffdf9a'), rgb('#f0c93e'), rgb('#4f9a3c'), rgb('#3a7a34')
SNOW = rgb('#e6eef6')
rnd = random.Random(12)


def tint(c, k=.1):
    f = 1 + (rnd.random() - .5) * 2 * k
    return tuple(v * f for v in c[:3]) + (c[3],)


LOOK = {   # wall, foot of the wall, iron of the roof, glass
    'hills': (rgb('#a8503a'), rgb('#7a3a2c'), rgb('#2f5d46', .4), rgb('#bfe0ee')),
    'canyon': (rgb('#c98a55'), rgb('#9a6038'), rgb('#6f3a28', .4), rgb('#f0dcb0')),
    'north': (rgb('#5f7088'), rgb('#434f63'), rgb('#2e3a52', .4), rgb('#cfe6f5')),
    'ash': (rgb('#5a4a50'), rgb('#3a343f'), rgb('#6a3a30', .4), rgb('#d89a78')),
    'city': (rgb('#8f9a8c'), rgb('#6a7468'), rgb('#3f5a52', .4), rgb('#a9cfc4')),
}
BACK, TOP = 7.2, 9.3


def curve(t):
    """the roof from the top of the wall to its open end above the train"""
    a = t * math.pi / 2
    return BACK - 6.4 * (1 - math.cos(a)), TOP + 3.0 * math.sin(a)


def window(b, x, glass, w=1.5, z0=4.3, z1=6.7):
    y = BACK - .3
    b.box((w * 2 + .5, .16, z1 - z0 + .3), (x, y + .02, (z0 + z1) / 2), col=CREAM), b.cone(w + .25, w + .25, .16, (x, y + .02, z1), (math.pi / 2, 0, 0), CREAM, 20)
    b.box((w * 2, .2, z1 - z0), (x, y - .02, (z0 + z1) / 2), col=glass), b.cone(w, w, .2, (x, y - .02, z1), (math.pi / 2, 0, 0), glass, 20)
    for q in (-w / 3, w / 3):
        b.box((.1, .1, z1 - z0 + w * .9), (x + q, y - .12, (z0 + z1 + w * .9) / 2), col=IRON)
    for z in (z0 + .8, z0 + 1.6, z1):
        b.box((w * 2, .1, .1), (x, y - .12, z), col=IRON)
    b.box((w * 2 + .8, .4, .16), (x, y - .1, z0 - .16), col=CREAM)


def rib(b, x, col, w=.22):
    P = [curve(i / 8) for i in range(9)]
    for (y0, z0), (y1, z1) in zip(P, P[1:]):
        b.box((w, math.hypot(y1 - y0, z1 - z0) + .08, .34), (x, (y0 + y1) / 2, (z0 + z1) / 2 - .16), (math.atan2(z1 - z0, y1 - y0), 0, 0), col)


for name, (WALL, FOOT, FE, GLASS) in LOOK.items():
    for kind in ('a', 'b'):
        b, g = MB(), MB()
        # the platform behind the train
        b.box((10, 5.2, 1.2), (0, 4.8, .35), col=tint(FOOT, .04))
        for i in range(8):
            b.box((1.22, 4.5, .06), (-4.375 + i * 1.25, 4.9, .97), col=tint(rgb('#9aa0a4'), .08))
        b.box((10, .5, .1), (0, 2.45, .96), col=CREAM), b.box((10, .14, .11), (0, 2.85, .97), col=YEL)
        # the wall, in rows of big stones
        b.box((10, .5, TOP), (0, BACK, TOP / 2), col=WALL)
        for r in range(11):
            for i in range(5):
                if rnd.random() < .42:
                    b.box((1.5, .1, .34), (-4.1 + i * 2 + (.9 if r % 2 else 0) - .4, BACK - .25, 1.6 + r * .72), col=tint(WALL, .16))
        b.box((10, .62, 1.2), (0, BACK, 1.5), col=FOOT), b.box((10, .66, .16), (0, BACK, 2.15), col=CREAM), b.box((10, .8, .34), (0, BACK, TOP - .1), col=CREAM), b.box((10, .7, .16), (0, BACK, 8.75), col=FOOT)
        for x in (-4.7, 4.7):
            b.box((.6, .9, TOP), (x, BACK - .1, TOP / 2), col=FOOT), b.box((.8, 1.1, .3), (x, BACK - .1, 8.9), col=CREAM)
        if kind == 'a':
            for x in (-2.35, 2.35):
                window(b, x, GLASS)
            for x in (-2.35, 2.35):                         # benches
                b.box((2, .5, .1), (x, 5.6, 1.45), col=WOOD), b.box((2, .1, .5), (x, 5.85, 1.85), col=WOOD)
                for q in (-.8, .8):
                    b.box((.1, .4, .45), (x + q, 5.6, 1.2), col=IRON)
        else:                                               # the way out, with a place for the name above it
            b.box((3.4, .2, 3.2), (0, BACK - .3, 2.6), col=CREAM), b.box((2.8, .24, 2.9), (0, BACK - .32, 2.4), col=WOOD2)
            for q in (-.7, .7):
                g.box((1.0, .26, 1.5), (q, BACK - .34, 2.9), col=rgb('#ffcf80'))
            for x in (-3.5, 3.5):
                window(b, x, GLASS, .62)
            b.box((5.4, .2, 1.4), (0, BACK - .32, 6.0), col=WOOD2), b.box((5.6, .12, .14), (0, BACK - .4, 6.76), col=BRASS), b.box((5.6, .12, .14), (0, BACK - .4, 5.24), col=BRASS)
            b.box((1.3, .7, .7), (-3.4, 4.8, 1.4), (0, 0, .1), rgb('#35688f')), b.box((.9, .6, .5), (-3.3, 4.8, 2.0), (0, 0, -.1), WOOD), b.box((1, .7, .6), (3.2, 4.9, 1.35), (0, 0, -.1), RED)
        # the roof: glass between iron ribs
        b.sheet(lambda u, v: V((-5 + 10 * u, *curve(v))), 8, 8, lambda u, v, p: GLASS if int(u * 7.99) % 2 else mix(GLASS, FE, .16))
        for x in (-5, -2.5, 0, 2.5, 5):
            rib(b, x, FE, .3 if abs(x) == 5 else .14)
        for t in (.3, .62, 1):
            y, z = curve(t)
            b.box((10, .2, .3 if t == 1 else .16), (0, y, z - .1), col=FE)
        # lamps on long rods
        for x in ((0,) if kind == 'b' else (-2.5, 2.5)):
            y, z = curve(.62)
            b.tube((x, y, z), (x, y, 8.0), .05, col=IRON, n=5), b.cone(.5, .12, .34, (x, y, 7.9), col=FE, n=12), g.ball(.24, (x, y, 7.66), col=LAMP, n=8)
        if name == 'city':                                  # plants have moved in
            for i in range(34):
                x, z = rnd.uniform(-4.8, 4.8), rnd.choice((8.9, 8.6, 8.2, 2.2, 2.0)) - rnd.random() * .5
                b.ico(rnd.uniform(.25, .55), (x, BACK - .4, z), 1, tint(rnd.choice((LEAF, LEAF2)), .2), False, rock_fn(i))
            for x in (-4.6, -1.0, 3.9):
                for q in range(9):
                    b.ico(.24 - q * .012, (x + math.sin(q * 1.3) * .14, BACK - .45, 8.4 - q * .5), 1, tint(LEAF, .2), False, rock_fn(q))
        if name == 'north':                                 # snow on the edge of the roof and in the corners
            for i in range(9):
                y, z = curve(1)
                b.cone(.09, .005, rnd.uniform(.4, .9), (-4.6 + i * 1.15 + rnd.random() * .3, y, z - .5), (math.pi, 0, 0), SNOW, 5)
        add(f'{name}_{kind}', ao=1.4, ground=None, solid=b, glow=g)
    # the end of the hall: a thick arch
    b = MB()
    b.box((1.3, 1.6, TOP + .3), (0, BACK, TOP / 2), col=FOOT)
    for z in range(0, 9, 2):
        b.box((1.42, 1.72, .9), (0, BACK, .8 + z), col=tint(WALL, .1))
    b.box((1.6, 1.9, .4), (0, BACK, TOP), col=CREAM)
    P = [curve(i / 8) for i in range(9)]
    for i, ((y0, z0), (y1, z1)) in enumerate(zip(P, P[1:])):
        for h, w, c in ((.9, 1.2, WALL if i % 2 else FOOT), (.2, 1.4, CREAM)):
            b.box((w, math.hypot(y1 - y0, z1 - z0) + .14, h), (0, (y0 + y1) / 2, (z0 + z1) / 2 + (0 if h > .5 else -.5)), (math.atan2(z1 - z0, y1 - y0), 0, 0), c)
    add(f'{name}_end', ao=1.2, ground=None, solid=b)

b = MB()                                        # the ground in front of the train: flat, with a yellow line on both sides
for i in range(8):
    b.box((1.22, 1.6, .2), (-4.375 + i * 1.25, -2.7, -.07), col=tint(rgb('#8f959a'), .07))
for y in (-1.85, -3.5):
    b.box((10, .16, .22), (0, y, -.07), col=YEL)
add('paving', ao=0, ground=None, solid=b)
b = MB()                                        # the end mark: a red and white line over the platform, and a board with arrows behind the train
for i in range(6):
    for j in range(2):
        b.box((.6, .36, .26), (-.3 + j * .6, -1.8 - i * .36, -.05), col=RED if (i + j) % 2 else CREAM)
for i in range(6):
    b.box((.26, .26, .9), (2.4, 2.4, .45 + i * .9), col=CREAM if i % 2 else RED)
b.box((2.9, .2, 1.7), (2.4, 2.24, 5.6), col=RED), b.box((2.6, .1, 1.4), (2.4, 2.12, 5.6), col=CREAM)
for x in (-.75, .05, .85):
    for k in (1, -1):
        b.box((.72, .08, .24), (2.4 + x, 2.04, 5.6 + k * .23), (0, k * .75, 0), RED)
add('mark', ao=0, ground=None, solid=b)
for n, on in (('sigred', 0), ('siggreen', 1)):  # the signal at the end of the platform
    b, g = MB(), MB()
    b.tube((0, 0, 0), (0, 0, 5.4), .1, .08, IRON, 8), b.box((.5, .3, 1.3), (0, -.05, 5.3), col=rgb('#22242a'))
    for z, c, k in ((5.62, '#ff4a3a', not on), (5.0, '#5ae06a', on)):
        (g if k else b).cone(.19, .19, .1, (0, -.24, z), (math.pi / 2, 0, 0), rgb(c) if k else rgb('#3c4147'), 12)
    b.box((1.7, .08, .34), (-.95, -.1, 4.35), (0, .75 if on else 0, 0), RED), b.box((.2, .1, .34), (-1.45, -.12, 4.35 + (.5 if on else 0) * 0), (0, .75 if on else 0, 0), CREAM) if not on else None
    add(n, ao=.4, ground=0, solid=b, glow=g)
done('railway')
