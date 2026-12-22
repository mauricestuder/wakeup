"""What a broken wagon looks like. The game puts these pieces on the engine and the wagons (js/train.js).
'hole' and 'dent' look towards the camera (-Y), 'spikes' lie on a roof, 'beams' stand on a floor."""
from lib import *

reset(9)
BLACK, IRON, STEEL = rgb('#14131c'), rgb('#3c4147', .6), rgb('#8d969c', .8)
WOOD, WOOD2, LIGHT, RUST = rgb('#9a6a3e'), rgb('#6f4a2b'), rgb('#e0b27a'), rgb('#a8502c')
rnd = random.Random(4)


def jag(b, r, col, up=False, n=11, squash=.8):
    """A black hole with a torn edge."""
    p = []
    for i in range(n):
        a, q = i / n * math.tau, r * (1 if i % 2 else .68) * (1 + rnd.uniform(-.12, .12))
        x, z = math.cos(a) * q, math.sin(a) * q * squash
        p.append((x, z, .02) if up else (x, -.02, z))
    c = (0, 0, .02) if up else (0, -.02, 0)
    for i in range(n):
        b.quad([c, p[i], p[(i + 1) % n], p[(i + 1) % n]], col, False)
    return p


b = MB()                                        # three boards of a wall are broken, 1.1 x 1 m
for x, z0, z1 in ((-.37, -.28, .3), (0, -.5, .5), (.37, -.2, .4)):
    b.box((.34, .04, z1 - z0), (x, -.02, (z0 + z1) / 2), col=BLACK)
    for z, s in ((z0, 1), (z1, -1)):             # splinters at both ends
        b.box((.1, .06, .2), (x - .1 * s, -.04, z + .07 * s), (0, .15 * s, 0), LIGHT)
        b.box((.1, .06, .12), (x + .08 * s, -.04, z + .04 * s), (0, -.2 * s, 0), WOOD)
add('hole', ao=0, ground=None, solid=b)

b = MB()                                        # torn iron, for the engine
for i, (x, y, z) in enumerate(jag(b, .62, BLACK, n=9)):
    a = math.atan2(z, x)
    b.cone(.15, .01, .36, (x * 1.05, -.12, z * 1.05), (.6, -a + math.pi / 2, 0), RUST if i % 2 else STEEL, 4, smooth=False)
add('dent', ao=0, ground=None, solid=b)

b = MB()                                        # a roof that is broken open
for i, (x, y, z) in enumerate(jag(b, .9, BLACK, True, 10, .7)):
    b.box((.17, .07, .26 + .16 * (i % 3) / 2), (x, y, .1), (rnd.uniform(-.5, .5), rnd.uniform(-.7, .7), 0), LIGHT if i % 2 else WOOD2)
add('spikes', ao=0, ground=None, solid=b)

b = MB()                                        # beams that fell down inside
b.box((.2, .2, 2.7), (-.5, 0, 1.15), (0, .62, 0), WOOD), b.box((.18, .18, 2.3), (.55, .16, 1.0), (0, -.5, 0), LIGHT)
for i in range(7):
    b.box((.7, .16, .07), (-1.2 + i * .4, rnd.uniform(-.3, .3), .06 + .05 * (i % 2)), (rnd.uniform(-.2, .2), rnd.uniform(-.25, .25), rnd.uniform(0, 3)), LIGHT if i % 2 else WOOD2)
add('beams', ao=0, ground=None, solid=b)
b, g = MB(), MB()                                # daylight through a broken wall, seen from inside
for x, z0, z1 in ((-.37, -.28, .3), (0, -.5, .5), (.37, -.2, .4)):
    b.box((.42, .03, z1 - z0 + .1), (x, 0, (z0 + z1) / 2), col=BLACK)
    g.box((.3, .04, z1 - z0), (x, -.02, (z0 + z1) / 2), col=rgb('#8fb4d8'))
    for z, s in ((z0, 1), (z1, -1)):
        b.box((.1, .06, .2), (x - .1 * s, -.05, z + .07 * s), (0, .15 * s, 0), LIGHT)
b.box((1.15, .06, .15), (.05, -.08, .02), (0, .35, 0), LIGHT)
add('gap', ao=0, ground=None, solid=b, glow=g)

b = MB()                                        # broken boards on the floor
for x, y, z, a, t, l, c in ((-.3, 0, .05, .3, 0, 1.3, LIGHT), (.35, .1, .12, -.5, .12, 1.1, WOOD), (0, -.15, .2, .1, -.22, .9, LIGHT), (.7, -.1, .05, 1.0, 0, .6, LIGHT), (-.8, .1, .06, -.9, 0, .5, WOOD)):
    b.box((l, .17, .07), (x, y, z), (0, t, a), c)
b.box((.12, .08, .5), (-.1, .1, .25), (0, .7, 0), LIGHT)
add('mess', ao=0, ground=None, solid=b)
done('damage')
