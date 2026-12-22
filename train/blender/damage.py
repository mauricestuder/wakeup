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


b = MB()                                        # a hole in a wall of boards, 1.8 m
for i, (x, y, z) in enumerate(jag(b, .95, BLACK)):
    a = math.atan2(z, x)
    l = .34 + .22 * (i % 3) / 2
    b.box((.13, .07, l), (x * 1.02, -.07, z * 1.02), (.35, -a + math.pi / 2 + rnd.uniform(-.4, .4), 0), LIGHT if i % 2 else WOOD)
b.box((1.5, .07, .2), (.1, -.13, .16), (0, .42, 0), LIGHT)
add('hole', ao=0, ground=None, solid=b)

b = MB()                                        # torn iron, for the engine
for i, (x, y, z) in enumerate(jag(b, .62, BLACK, n=9)):
    a = math.atan2(z, x)
    b.cone(.15, .01, .36, (x * 1.05, -.12, z * 1.05), (.6, -a + math.pi / 2, 0), RUST if i % 2 else STEEL, 4, smooth=False)
add('dent', ao=0, ground=None, solid=b)

b = MB()                                        # a roof that is broken open
for i, (x, y, z) in enumerate(jag(b, 1.15, BLACK, True, 12, .7)):
    b.box((.17, .07, .45 + .4 * (i % 3) / 2), (x, y, .2), (rnd.uniform(-.5, .5), rnd.uniform(-.7, .7), 0), LIGHT if i % 2 else WOOD2)
b.box((.16, .16, 1.3), (.35, .1, .4), (.1, .6, 0), WOOD)
add('spikes', ao=0, ground=None, solid=b)

b = MB()                                        # beams that fell down inside
b.box((.2, .2, 2.7), (-.5, 0, 1.15), (0, .62, 0), WOOD), b.box((.18, .18, 2.3), (.55, .16, 1.0), (0, -.5, 0), LIGHT)
for i in range(7):
    b.box((.7, .16, .07), (-1.2 + i * .4, rnd.uniform(-.3, .3), .06 + .05 * (i % 2)), (rnd.uniform(-.2, .2), rnd.uniform(-.25, .25), rnd.uniform(0, 3)), LIGHT if i % 2 else WOOD2)
add('beams', ao=0, ground=None, solid=b)
done('damage')
