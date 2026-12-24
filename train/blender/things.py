"""What you can use beside the track, what hangs over it, and what you carry. Things to use are thin (y -.45 to .45): they stand right behind your way."""
from lib import *

reset(9)
WOOD, WOOD2, IRON, STEEL = rgb('#9a6a3e'), rgb('#6f4a2b'), rgb('#3c4147', .6), rgb('#8d969c', .8)
RED, CREAM, BRASS, BLUE = rgb('#b23a2a'), rgb('#ecdcb4'), rgb('#d9a13c', .9), rgb('#35688f')
LEAF, LEAF2, STONE, STONE2 = rgb('#4f9a3c'), rgb('#7cc04a'), rgb('#7a7f88'), rgb('#5b606b')
HAY, HAY2, ICE, ICE2, YEL = rgb('#e0b84a'), rgb('#c2913a'), rgb('#a9dcf2', .4), rgb('#dff4ff', .4), rgb('#f0c93e')
LAMP = rgb('#ffdf9a')
rnd = random.Random(5)


def keg(b, x, y, z, r=.3, h=.72, col=WOOD):
    b.lathe([(r * .8, z), (r, z + h * .3), (r, z + h * .7), (r * .8, z + h), (.01, z + h)], Matrix.Translation((x, y, 0)), col, 14)
    for k in (.16, .84):
        b.lathe([(r * .93, z + h * k - .04), (r * 1.03, z + h * k), (r * .93, z + h * k + .04)], Matrix.Translation((x, y, 0)), IRON, 14)


b = MB()
keg(b, 0, 0, -.36, .3, .72, RED)
add('keg', ao=.3, ground=None, solid=b)

b = MB()                                        # a pump with a trough
b.box((1.5, .7, .1), (0, 0, .05), col=STONE), b.cone(.17, .14, 1.15, (-.35, 0, .65), col=BLUE, n=12), b.cone(.2, .12, .16, (-.35, 0, 1.3), col=BLUE, n=12)
b.path([(-.3, 0, 1.0), (.02, 0, 1.05), (.12, 0, .85)], .07, BLUE, 8), b.path([(-.4, 0, 1.3), (-.7, 0, 1.45), (-.95, 0, 1.05)], .04, IRON, 6)
b.box((.75, .6, .42), (.3, 0, .3), col=WOOD2), b.box((.62, .48, .06), (.3, 0, .5), col=rgb('#6fc3e8'))
add('pump', ao=.5, ground=0, solid=b)

b = MB()                                        # a heap of hay with a fork in it
for i in range(60):
    x = rnd.uniform(-.85, .85)
    z = rnd.random() * (1.15 - abs(x) * .9)
    b.box((rnd.uniform(.35, .6), .3, .09), (x * .85, rnd.uniform(-.28, .28), .08 + z), (rnd.uniform(-.3, .3), rnd.uniform(-.6, .6), rnd.uniform(-.4, .4)), HAY if i % 3 else HAY2)
b.ball(.75, (0, 0, .3), (1.05, .5, 1), HAY2, 12)
b.tube((.35, -.1, .7), (.8, -.1, 1.75), .035, col=WOOD2, n=6)
add('hay', ao=.4, ground=0, solid=b)

b, g = MB(), MB()                               # a rock with iron in it
b.ico(.72, (-.1, 0, .42), 2, STONE, False, rock_fn(3)), b.ico(.45, (.6, .05, .25), 1, STONE2, False, rock_fn(5)), b.ico(.34, (-.72, 0, .2), 1, STONE2, False, rock_fn(8))
for x, z, r in ((-.4, .62, .15), (-.02, .85, .17), (.22, .42, .16), (-.18, .3, .12), (.6, .42, .13)):
    b.ico(r, (x, -.68 if x < .5 else -.42, z), 0, YEL, False)
add('ore', ao=.5, ground=0, solid=b)

b = MB()                                        # a cactus with fruits
b.tube((0, 0, 0), (0, 0, 1.55), .22, .2, LEAF, 10), b.ball(.2, (0, 0, 1.55), col=LEAF, n=10)
for s, z, h in ((-1, .6, .55), (1, .85, .45)):
    b.path([(s * .1, 0, z), (s * .48, 0, z + .05), (s * .52, 0, z + h)], .14, LEAF, 8), b.ball(.14, (s * .52, 0, z + h), col=LEAF, n=8)
    b.ball(.12, (s * .52, -.06, z + h + .16), col=rgb('#e8407a'), n=8)
for x, z in ((-.08, 1.76), (.12, 1.72), (.02, 1.86)):
    b.ball(.12, (x, -.05, z), col=rgb('#e8407a'), n=8)
for i in range(9):
    b.box((.05, .05, .05), ((i % 3 - 1) * .11, -.21, .25 + i * .14), col=CREAM)
add('fruitcactus', ao=.4, ground=0, solid=b)

b = MB()                                        # something is frozen in a block of ice
b.box((1.25, .75, 1.05), (0, 0, .52), (0, 0, .04), ICE), b.box((.5, .5, .5), (.7, .02, .22), (0, .2, .1), ICE2), b.box((.4, .5, .34), (-.75, .02, .15), (0, -.2, 0), ICE2)
b.box((.7, .1, .46), (0, -.36, .45), col=RED), b.box((.74, .12, .08), (0, -.37, .5), col=BRASS), b.box((.13, .14, .16), (0, -.38, .5), col=BRASS)
for x, z, l in ((-.5, .85, .3), (.42, .92, .22), (.5, .3, .3)):
    b.box((.06, .06, l), (x, -.39, z), (0, .7, 0), ICE2)
add('icebox', ao=.3, ground=0, solid=b)

b = MB()                                        # a hole in the ice with a fishing rod
b.lathe([(.4, .02), (.46, .14), (.66, .14), (.74, .0)], Matrix.Translation((.3, 0, 0)), ICE2, 16), b.cone(.42, .42, .04, (.3, 0, .05), col=rgb('#2a5a86'), n=16)
b.tube((-.55, 0, .1), (.28, 0, 1.45), .035, col=WOOD, n=6), b.tube((.28, 0, 1.45), (.3, 0, .1), .012, col=CREAM, n=4), b.box((.5, .4, .34), (-.75, 0, .17), col=WOOD2)
b.ball(.13, (-.82, -.1, .42), (1.7, .6, .8), BLUE, 8), b.cone(.12, .02, .2, (-1.08, -.1, .42), (0, -math.pi / 2, 0), BLUE, 6)
add('fishing', ao=.3, ground=0, solid=b)

b, g = MB(), MB()                               # an old drinks machine with moss
b.box((1.0, .72, 1.75), (0, 0, .9), col=RED), b.box((1.06, .78, .1), (0, 0, .06), col=IRON), b.box((.6, .05, 1.0), (-.13, -.37, 1.15), col=rgb('#1c2430'))
g.box((.86, .05, .16), (0, -.37, 1.72 - .06), col=LAMP), b.box((.55, .06, .2), (-.1, -.37, .38), col=IRON)
for q in range(3):
    for i in range(3):
        b.cone(.07, .07, .2, (-.33 + i * .2, -.4, .85 + q * .3), col=[YEL, BLUE, LEAF2][(i + q) % 3], n=8)
for i in range(4):
    b.box((.09, .05, .07), (.35, -.37, 1.0 + i * .14), col=CREAM)
for x, z in ((-.4, 1.82), (0, 1.84), (.35, 1.8), (.5, 1.6)):
    b.ball(.19, (x, -.05, z), (1.2, 1.2, .5), LEAF, 7)
add('drinks', ao=.4, ground=0, solid=b, glow=g)

b = MB()                                        # a shopping cart full of old things
for z in (.55, .75, .95, 1.12):
    for y in (-.32, .32):
        b.tube((-.62, y, z), (.55, y, z), .02, col=STEEL, n=4)
for i in range(7):
    x = -.6 + i * .19
    b.tube((x, -.32, .55), (x, -.32, 1.12), .02, col=STEEL, n=4), b.tube((x, .32, .55), (x, .32, 1.12), .02, col=STEEL, n=4)
b.box((1.2, .66, .04), (0, 0, .53), col=STEEL), b.tube((-.62, -.34, 1.2), (-.62, .34, 1.2), .05, col=RED, n=8), b.tube((-.62, 0, 1.1), (-.62, 0, 1.2), .03, col=STEEL)
b.box((1.0, .05, .05), (0, -.25, .28), col=IRON), b.box((1.0, .05, .05), (0, .25, .28), col=IRON)
for x in (-.45, .45):
    for y in (-.27, .27):
        b.tube((x, y, .5), (x, y, .12), .025, col=IRON), b.cone(.1, .1, .06, (x, y, .1), (math.pi / 2, 0, 0), IRON, 10)
b.box((.42, .4, .4), (-.3, 0, .85), (0, .2, .2), WOOD), b.cone(.2, .2, .36, (.2, 0, .9), (.3, .5, 0), BRASS, 10), b.box((.3, .3, .5), (.42, .05, .95), (0, -.3, 0), BLUE), b.ball(.2, (0, -.1, 1.15), (1.2, 1, .7), LEAF, 7)
add('cart', ao=.3, ground=0, solid=b)

# ---------- hangs over the track, like the sacks of coal. The origin is the middle of the thing
b = MB()
b.lathe([(.22, -.3), (.36, .05), (.3, .05), (.2, -.2), (.01, -.2)], None, WOOD, 14), b.path([(-.33, 0, .05), (-.2, 0, .4), (0, 0, .5), (.2, 0, .4), (.33, 0, .05)], .03, WOOD2, 5)
for x, y, z in ((-.17, -.08, .1), (.05, -.12, .12), (.2, .05, .1), (-.03, .12, .14), (.02, -.02, .26)):
    b.ball(.14, (x, y, z), col=rgb('#e2402f'), n=8)
b.box((.12, .04, .06), (.08, -.06, .4), (0, .5, 0), LEAF)
add('apples', ao=.2, ground=None, solid=b)
b = MB()
b.lathe([(.2, -.3), (.34, .12), (.29, .12), (.18, -.22), (.01, -.22)], None, STEEL, 12), b.path([(-.32, 0, .1), (-.2, 0, .42), (0, 0, .5), (.2, 0, .42), (.32, 0, .1)], .03, IRON, 5)
for x, y in ((-.14, -.06), (.12, -.08), (0, .1), (.02, -.02)):
    b.ico(.15, (x, y, .16 + x * x), 0, YEL if x > 0 else STONE, False)
add('bucket', ao=.2, ground=None, solid=b)
b, g = MB(), MB()
b.cone(.26, .24, .1, (0, 0, -.3), col=IRON, n=10), b.cone(.27, .08, .18, (0, 0, .24), col=IRON, n=10), b.path([(-.18, 0, .3), (0, 0, .52), (.18, 0, .3)], .03, IRON, 5), g.cone(.19, .19, .42, (0, 0, -.05), col=rgb('#ffb04a'), n=10)
for a in range(4):
    b.tube((.22 * math.cos(a * 1.57 + .78), .22 * math.sin(a * 1.57 + .78), -.3), (.22 * math.cos(a * 1.57 + .78), .22 * math.sin(a * 1.57 + .78), .18), .025, col=IRON, n=4)
add('warmlamp', ao=0, ground=None, solid=b, glow=g)
b = MB()
for q in range(3):
    for i in range(6):
        a = i * 1.047 + q * .5
        r = .12 + q * .09
        b.path([(r * .5 * math.cos(a), r * .5 * math.sin(a), .3 - q * .2), (r * 1.5 * math.cos(a), r * 1.5 * math.sin(a), .18 - q * .2), (r * 1.4 * math.cos(a), r * 1.4 * math.sin(a), .36 - q * .2 - .3)], .058, YEL, 6)
b.tube((0, 0, -.3), (0, 0, .5), .05, col=LEAF, n=6)
add('bananas', ao=.1, ground=None, solid=b)
b = MB()                                        # coal on the floor of the cab, in front of the fire (thin: people walk behind it)
for i in range(34):
    x = rnd.uniform(-.62, .62)
    b.ico(rnd.uniform(.075, .125), (x, rnd.uniform(-.12, .12), .05 + rnd.random() * .3 * (1 - (abs(x) / .66) ** 1.5)), 0, rgb('#1c1d22', .35) if i % 3 else rgb('#4a4e5a', .5), False, rock_fn(i))
add('coalpile', ao=.3, ground=0, solid=b)
done('things')
