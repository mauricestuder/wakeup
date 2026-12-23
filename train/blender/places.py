"""Track, tunnels, bridges, stations, the Haven, things to pick up. Tunnel and gate are cut open on the camera side."""
from lib import *

reset(6)
WOOD, WOOD2, WOOD3 = rgb('#a5744a'), rgb('#6f4a2b'), rgb('#c39a68')
IRON, STEEL, BRASS = rgb('#3c4147', .6), rgb('#98a1a8', .8), rgb('#d9a13c', .9)
STONE, STONE2, RED, CREAM = rgb('#8d8778'), rgb('#6e695e'), rgb('#b23a2a'), rgb('#ecdcb4')
LAMP, COAL, GREEN, BLUE = rgb('#ffdf9a'), rgb('#22242a', .3), rgb('#3a6a4c'), rgb('#35688f')
rnd = random.Random(8)


def tint(c, k=.12):
    f = 1 + (rnd.random() - .5) * 2 * k
    return tuple(v * f for v in c[:3]) + (c[3],)


b = MB()                                        # 10 m of track
for i in range(14):
    b.box((.3, 2.5, .16), (-4.64 + i * .714, rnd.uniform(-.04, .04), -.14), (0, 0, rnd.uniform(-.03, .03)), tint(WOOD2, .25))
for y in (-.74, .74):
    b.box((10.02, .15, .05), (0, y, -.05), col=IRON), b.box((10.02, .04, .1), (0, y, 0), col=IRON), b.box((10.02, .09, .05), (0, y, .06), col=STEEL)
add('track', ao=.5, ground=-.22, solid=b)

b = MB()                                        # 10 m of ballast
for i in range(38):
    k, y = rnd.uniform(.11, .2), rnd.uniform(-1.75, 1.75)
    b.ico(k, (rnd.uniform(-5, 5), y, -.26 - max(0, abs(y) - 1.3) * .5), 0, tint(STONE, .3), False)
b.box((10, 3.0, .1), (0, 0, -.3), col=STONE2)
add('ballast', ao=0, ground=None, solid=b)

# ---------- tunnel: 10 m of rock with the front cut away
b, g = MB(), MB()
rock = rock_fn(3)
b.sheet(lambda u, v: V((-5 + 10 * u, 2.3 + .35 * noise.noise(V((u * 5, v * 4, 1))) * (0 < u < 1), -.4 + 6.2 * v)), 12, 6, grain('#6b6257', '#544c44', 1.2))
b.sheet(lambda u, v: V((-5 + 10 * u, 2.5 - 4.5 * v, 5.75 + .25 * noise.noise(V((u * 5, v * 3, 7))) * (0 < u < 1))), 12, 5, grain('#5a5249', '#443e38', 1.2))
b.sheet(lambda u, v: V((-5 + 10 * u, -2.05 - .3 * noise.noise(V((u * 5, v * 5, 3))) * (0 < u < 1) * (v > 0), 5.75 + 4.2 * v + .25 * noise.noise(V((u * 5, 3, 7))) * (0 < u < 1) * (1 - v))), 12, 5, grain('#7d7263', '#5d554b', 1.0))
for x in (-3.4, 1.6):
    for s in (0,):
        b.box((.3, .3, 5.6), (x, 1.95, 2.6), col=tint(WOOD2)), b.box((.34, 4.2, .34), (x, 0, 5.5), col=tint(WOOD2))
        b.box((.2, .2, 1.4), (x, 1.5, 5.0), (.75, 0, 0), WOOD2)
b.tube((-1, 1.9, 3.7), (-1, 1.6, 3.7), .03, col=IRON)
g.ball(.13, (-1, 1.55, 3.6), col=LAMP, n=8)
add('tunnel', ao=1.2, ground=None, solid=b, glow=g)
b = MB()                                        # portal, stands at x = 0, the tunnel is behind it
for s in (1,):
    for i in range(8):
        b.box((1.2, 1.0, .74), (0, 2.6, .2 + i * .76), col=tint(STONE, .18))
for i in range(6):
    b.box((1.25, .86, 1.1), (0, 2.2 - i * .86, 6.25 + .12 * math.sin(i / 5 * math.pi)), col=tint(STONE, .18))
b.box((1.4, 5.6, .35), (0, .2, 7.0), col=STONE2)
b.box((.14, 1.7, .6), (-.68, .2, 6.2), col=WOOD2)
for i in range(5):
    b.box((.02, .16, .4), (-.76, -.4 + i * .3, 6.2), (.5, 0, 0), BRASS if i % 2 else rgb('#1c1c1c'))
add('portal', ao=1.0, ground=-.2, solid=b)

b = MB()                                        # 10 m of wooden bridge
b.box((10, 7.6, .22), (0, -2.1, -.38), col=WOOD2)
for i in range(20):
    b.box((.44, 8.3, .12), (-4.75 + i * .5, -2.25, -.28), (0, 0, rnd.uniform(-.02, .02)), tint(WOOD, .2))
for y in (-6.2, 1.7):
    b.box((10, .2, .5), (0, y, -.62), col=WOOD)
    for x in (-5, 0):
        b.box((.12, .12, .95), (x + .1, y, .2), col=WOOD)
    b.box((10, .07, .1), (0, y, .62), col=WOOD)
for x in (0,):
    for y, s in ((-6, -1), (-2.2, -.3), (1.6, 1)):
        b.tube((x, y, -.6), (x, y + s * 2.0, -20), .22, .27, tint(WOOD), 8)
    for z in (-4, -8.5, -13):
        k = -z / 20 * 2
        b.box((.26, 8.1 + 2 * k, .3), (x, -2.2, z), col=tint(WOOD))
    for z in (-1, -5, -9.5):
        for s in (-1, 1):
            b.tube((x - .15 * s, -2.2 - s * 3.9, z), (x - .15 * s, -2.2 + s * 4.5, z - 3.8), .09, col=WOOD2, n=5)
for s in (-1, 1):
    b.tube((s * 5, 1.7, -.8), (0, 1.7, -4), .12, col=WOOD, n=6), b.tube((s * 5, -6.2, -.8), (0, -6.2, -4), .12, col=WOOD, n=6)
add('bridge', ao=1.0, ground=None, solid=b)
b = MB()                                        # 10 m of bridge for the track behind the train
b.box((10, 3.2, .22), (0, 0, -.38), col=WOOD2)
for i in range(20):
    b.box((.44, 3.6, .12), (-4.75 + i * .5, 0, -.28), (0, 0, rnd.uniform(-.02, .02)), tint(WOOD, .2))
for y in (-1.5, 1.5):
    b.tube((0, y, -.6), (0, y * 1.8, -20), .22, .27, tint(WOOD), 8)
for z in (-4, -8.5, -13):
    b.box((.26, 3.4 - z / 9, .3), (0, 0, z), col=tint(WOOD))
add('bridge2', ao=1.0, ground=None, solid=b)


# ---------- station
def house(b, g, gl, w, d, h, wall, roof, doors=(), wins=(), hr=1.6):
    n = int(w / .4)
    for i in range(n):
        b.box((w / n - .02, d, h), (-w / 2 + (i + .5) * w / n, 0, h / 2), col=tint(wall))
    for x in (-w / 2, w / 2):
        for y in (-d / 2, d / 2):
            b.box((.2, .2, h + .05), (x, y, h / 2), col=CREAM)
    N = 6
    for s in (-1, 1):
        L = math.hypot(d / 2 + .5, hr)
        for i in range(N):
            t = (i + .5) / N
            for k in range(int(w)):
                b.box(((w + 1) / int(w) - .02, L / N + .06, .08), (-(w + 1) / 2 + (k + .5) * (w + 1) / int(w), s * (d / 2 + .5) * (1 - t), h + hr * t + .02), (-s * math.atan2(hr, d / 2 + .5), 0, 0), tint(roof, .16))
    for x in (-w / 2, w / 2):
        s = b.bm
        b.quad([(x, -d / 2, h), (x, d / 2, h), (x, 0, h + hr * .95)], wall, False), b.quad([(x, 0, h + hr * .95), (x, d / 2, h), (x, -d / 2, h)], wall, False)
    for x in wins:
        b.box((1.1, .14, 1.3), (x, -d / 2 - .03, h * .55), col=CREAM)
        g.box((.9, .16, 1.1), (x, -d / 2 - .035, h * .55), col=rgb('#ffcf80'))
        b.box((.06, .2, 1.1), (x, -d / 2 - .03, h * .55), col=CREAM), b.box((.9, .2, .06), (x, -d / 2 - .03, h * .55), col=CREAM)
    for x in doors:
        b.box((1.3, .14, 2.3), (x, -d / 2 - .03, 1.15), col=CREAM), b.box((1.05, .18, 2.1), (x, -d / 2 - .04, 1.05), col=RED)
        b.ball(.06, (x + .38, -d / 2 - .16, 1.05), col=BRASS, n=6)


b, g = MB(), MB()
b.box((16, 6.4, .6), (0, 0, -.1), col=STONE2)
for i in range(32):
    b.box((.48, 6.6, .1), (-7.75 + i * .5, 0, .24), col=tint(WOOD, .15))
hb, hg = MB(), MB()
house(b, g, None, 8, 3.6, 3.6, rgb('#d8b878'), rgb('#7a3a2c'), (0,), (-2.6, 2.6), 1.9)
for x in (-7, -3.6, 3.6, 7):
    b.box((.18, .18, 3.2), (x, -2.9, 1.9), col=WOOD2)
b.box((15.4, 2.6, .1), (0, -2.2, 3.62), (.14, 0, 0), rgb('#7a3a2c'))
b.box((3.6, .1, .8), (0, -3.2, 4.3), col=CREAM), b.box((3.8, .08, 1.0), (0, -3.16, 4.3), col=WOOD2)
b.cone(.5, .5, .12, (5.4, -3.1, 3.0), (math.pi / 2, 0, 0), WOOD2, 18), g.cone(.42, .42, .13, (5.4, -3.12, 3.0), (math.pi / 2, 0, 0), rgb('#fff4d8'), 18)
b.box((.04, .04, .34), (5.4, -3.2, 3.12), col=IRON), b.box((.24, .04, .04), (5.5, -3.2, 3.0), col=IRON)
for x in (-5.6, 5.6):
    b.box((1.8, .5, .08), (x, -1.9, .75), col=WOOD), b.box((1.8, .08, .5), (x, -1.7, 1.1), col=WOOD)
    for q in (-.7, .7):
        b.box((.08, .4, .5), (x + q, -1.9, .5), col=IRON)
for x in (-4.4, 4.4):
    g.ball(.16, (x, -3.0, 3.2), col=LAMP, n=8)
b.box((1.0, .7, .7), (-6.6, .4, .65), col=BLUE), b.box((.8, .5, .5), (-6.5, .4, 1.25), col=WOOD)
for i in range(4):
    b.box((.7, .7, .7), (6.3 + (i % 2) * .75, .9, .65 + (i // 2) * .7), col=tint(WOOD))
add('station', ao=1.4, ground=-.4, solid=b, glow=g)

b = MB()                                        # water tower
for x in (-1.3, 1.3):
    for y in (-1.3, 1.3):
        b.tube((x * 1.25, y * 1.25, -.3), (x, y, 5), .15, col=WOOD2, n=7)
for z in (1.6, 3.4):
    for s in (-1, 1):
        b.box((3.1, .12, .14), (0, s * 1.4, z), (0, .3 * s, 0), WOOD), b.box((.12, 3.1, .14), (s * 1.4, 0, z), (.3 * s, 0, 0), WOOD)
b.box((3.6, 3.6, .2), (0, 0, 5.05), col=WOOD2)
for i in range(22):
    a = i * 2 * math.pi / 22
    b.box((.1, .52, 2.9), (1.75 * math.cos(a), 1.75 * math.sin(a), 6.6), (0, 0, a), tint(WOOD3, .15))
for z in (5.6, 6.6, 7.6):
    b.lathe([(1.79, z), (1.86, z), (1.86, z + .1), (1.79, z + .1)], None, IRON, 22)
b.cone(2.1, .1, 1.1, (0, 0, 8.6), col=rgb('#7a3a2c'), n=16)
b.path([(0, -1.8, 5.6), (0, -2.6, 5.7), (0, -3.6, 5.5), (0, -3.9, 4.9)], .16, IRON, 8)
add('watertower', ao=1.2, ground=-.3, solid=b)

b, g = MB(), MB()                               # lamp post
b.cone(.18, .12, .5, (0, 0, .25), col=IRON, n=10), b.tube((0, 0, .4), (0, 0, 3.6), .06, .045, IRON, 8)
b.path([(0, 0, 3.4), (0, -.25, 3.7), (0, -.5, 3.6)], .035, IRON, 6), b.cone(.22, .06, .16, (0, -.5, 3.55), col=IRON, n=10), g.ball(.13, (0, -.5, 3.42), col=LAMP, n=8)
add('lamp', ao=.4, ground=0, solid=b, glow=g)

b = MB()                                        # sign before a station
for x in (-1.4, 1.4):
    b.box((.14, .14, 2.6), (x, 0, 1.3), col=WOOD2)
b.box((3.6, .1, .9), (0, -.05, 2.2), col=CREAM), b.box((3.8, .08, 1.1), (0, 0, 2.2), col=RED)
for i in range(5):
    b.box((.34, .02, .1), (-1.1 + i * .55, -.11, 2.2), col=WOOD2)
add('sign', ao=.5, ground=0, solid=b)

b = MB()                                        # shed with coal
for i in range(12):
    b.box((.4, .12, 2.4), (-2.3 + i * .42, 1.6, 1.2), col=tint(WOOD))
for x in (-2.5, 2.5):
    for y in (-1.4, 1.6):
        b.box((.18, .18, 2.9), (x, y, 1.4), col=WOOD2)
b.box((5.8, 3.9, .1), (0, .1, 2.9), (.12, 0, 0), rgb('#59616a', .4))
for i in range(50):
    a, r = rnd.random() * 6.28, rnd.random() ** .6 * 2
    b.ico(rnd.uniform(.14, .26), (r * math.cos(a), .3 + r * .55 * math.sin(a), max(.05, 1.3 - r * .65)), 1, COAL, False, rock_fn(i))
add('coalshed', ao=1.0, ground=-.1, solid=b)

# ---------- haven: a stone wall with a gate (cut open), and a hall
b, g = MB(), MB()
for x in range(6):
    for z in range(9):
        o = .6 if z % 2 else 0
        b.box((1.18, 1.6, .98), (-3 + x * 1.2 + o, 3.4, .3 + z), col=tint(STONE, .16))
for z in range(6, 10):
    for i in range(5):
        b.box((6.6, 1.38, .98), (.2, 2.2 - i * 1.4, .4 + z), col=tint(STONE, .16))
for i in range(6):
    b.box((.9, 1.2, 1.0), (-2.6 + (i % 3) * 2.6, 2.4 if i < 3 else -3.2, 11.0), col=STONE2)
for i in range(9):
    b.box((.12, .12, 1.4), (-1, 2.4 - i * .62, 5.8), col=IRON), b.cone(.1, .005, .3, (-1, 2.4 - i * .62, 4.98), (math.pi, 0, 0), IRON, 4)
b.box((.16, 5.6, .16), (-1, 0, 6.1), col=IRON)
for y in (-3.95,):
    b.sheet(lambda u, v: V((-1.6 + 3.2 * u, y - .03, 9.6 - 3.2 * v + (.5 * abs(u - .5) * 2 if v == 1 else 0))), 4, 4, lambda u, v, p: RED if v < .85 else BRASS)
    b.cone(.6, .6, .06, (0, y - .06, 8.4), (math.pi / 2, 0, 0), BRASS, 16)
for x in (-2.6, 2.6):
    g.ball(.2, (x, -4.2, 7.0), col=LAMP, n=8), b.cone(.28, .1, .3, (x, -4.2, 7.3), col=IRON, n=8)
add('gate', ao=1.6, ground=-.3, solid=b, glow=g)
b = MB()
for x in range(9):
    for z in range(7):
        b.box((1.19, 1.4, .98), (-4.4 + x * 1.2 - (.6 if z % 2 else 0), 0, .3 + z), col=tint(STONE, .16))
for i in range(5):
    b.box((1.0, 1.5, .9), (-4.4 + i * 2.2, 0, 7.3), col=STONE2)
add('wall', ao=1.2, ground=-.3, solid=b)
b, g = MB(), MB()
b.box((26, 8, .6), (0, 0, -.1), col=STONE2)
house(b, g, None, 18, 6, 5.4, rgb('#b8895a'), rgb('#3f5a52'), (-4, 4), (-7, -1.5, 1.5, 7), 3)
b.cone(1.3, 1.3, 3, (0, 0, 8.6), col=rgb('#b8895a'), n=8), b.cone(1.8, .05, 2.2, (0, 0, 11.1), col=rgb('#3f5a52'), n=8)
g.cone(.8, .8, .1, (0, -1.28, 8.8), (math.pi / 2, 0, 0), rgb('#fff0c8'), 20), b.box((.07, .05, .6), (0, -1.36, 9.05), col=IRON), b.box((.45, .05, .07), (.18, -1.36, 8.8), col=IRON)
for x in (-11.6, -9.8, 10, 11.4):
    b.box((1.2, 1.2, 1.2), (x, -1.6, .8), (0, 0, x), tint(WOOD))
for x in (-10.7, 10.7):
    b.box((2.6, 1.4, .1), (x, -3.2, 1.2), col=WOOD), b.box((2.9, 2.0, .06), (x, -3.2, 3.2), (.2, 0, 0), RED if x < 0 else BLUE)
    for q in (-1.3, 1.3):
        b.box((.1, .1, 3), (x + q, -3.9, 1.7), col=WOOD2), b.box((.1, .1, 3), (x + q, -2.5, 1.7), col=WOOD2)
    for i in range(6):
        b.ball(.16, (x - .9 + i * .36, -3.3, 1.36), col=(RED, rgb('#e0a030'), GREEN)[i % 3], n=8)
add('hall', ao=1.6, ground=-.4, solid=b, glow=g)

# ---------- on the track and to pick up
b = MB()
for i in range(7):
    b.tube((-.6 + (i % 3) * .6, -1.8, .3 + (i // 3) * .5), (-.6 + (i % 3) * .6 + rnd.uniform(-.3, .3), 1.8, .3 + (i // 3) * .5), .28, .25, tint(WOOD2, .2), 10)
for s in (-1, 1):
    b.tube((-1.2, s * .9, -.1), (.6, s * .9, 2.3), .13, col=WOOD, n=6), b.tube((1.2, s * .9, -.1), (-.5, s * .9, 2.2), .13, col=WOOD, n=6)
b.box((.08, 2.6, .5), (-1.1, 0, 1.5), (0, -.3, 0), RED), b.box((.09, 2.0, .14), (-1.13, 0, 1.5), (0, -.3, 0), CREAM)
add('barricade', ao=.8, ground=-.2, solid=b)
b = MB()
for i in range(3):
    b.tube((-.55, (i - 1) * .22 if i < 2 else -.11, .14 if i < 2 else .34), (.55, (i - 1) * .22 if i < 2 else -.11, .14 if i < 2 else .34), .13, col=WOOD, n=9)
    b.tube((.55, (i - 1) * .22 if i < 2 else -.11, .14 if i < 2 else .34), (.56, (i - 1) * .22 if i < 2 else -.11, .14 if i < 2 else .34), .11, col=WOOD3, n=9)
b.box((.07, .56, .5), (0, -.1, .24), col=rgb('#d8c090'))
add('wood', ao=.3, ground=0, solid=b)
b = MB()
for i in range(5):
    b.box((rnd.uniform(.4, .75), .28, .06), (rnd.uniform(-.12, .12), rnd.uniform(-.1, .1), .08 + i * .09), (rnd.uniform(-.3, .3), rnd.uniform(-.25, .25), i * .9), STEEL if i % 2 else rgb('#a4552e', .3))
b.tube((-.3, .1, .1), (.25, -.1, .55), .05, col=IRON, n=8)
add('iron', ao=.3, ground=0, solid=b)


def gear(b, x, y, z, r, rot, col):
    M = Matrix.Translation((x, y, z)) @ Euler(rot).to_matrix().to_4x4()
    b.lathe([(r * .35, -.05), (r * .82, -.05), (r * .82, .05), (r * .35, .05), (r * .35, -.05)], M, col, 20, False)
    for i in range(9):
        a = i * 2 * math.pi / 9
        b.box((r * .3, r * .28, .1), (r * .92 * math.cos(a), r * .92 * math.sin(a), 0), (0, 0, a), col, M)


b = MB()
gear(b, 0, 0, .34, .33, (1.45, .1, 0), BRASS), gear(b, .28, .12, .08, .27, (.1, 0, 0), STEEL)
add('gears', ao=.2, ground=0, solid=b)
b = MB()
for i, (x, z, r) in enumerate(((-.2, .07, 0), (.2, .07, .1), (0, .21, .05))):
    b.sheet(lambda u, v, x=x, z=z: V((x - .17 + .34 * u, (-.24 + .48 * v) * .9, z)), 1, 1, BRASS)
    b.box((.34, .5, .13), (x, 0, z), (0, 0, r), rgb('#ffc23c', .95))
add('gold', ao=.2, ground=0, solid=b)
b = MB()
b.lathe([(.02, 0), (.27, .02), (.33, .2), (.29, .42), (.14, .54), (.2, .64)], None, rgb('#7a6a50'), 14)
b.lathe([(.13, .52), (.165, .54), (.13, .57)], None, WOOD3, 12)
for i in range(6):
    b.ico(.08, (.13 * math.cos(i), .13 * math.sin(i), .62), 0, COAL, False)
add('coal', ao=.3, ground=0, solid=b)
b = MB()
b.box((.8, .8, .74), (0, 0, .4), col=WOOD)
for s in (-1, 1):
    for z in (.08, .72):
        b.box((.88, .07, .12), (0, s * .4, z), col=WOOD2), b.box((.07, .88, .12), (s * .4, 0, z), col=WOOD2)
    for x in (-.38, .38):
        b.box((.12, .07, .7), (x, s * .41, .4), col=WOOD2)
    b.box((.07, .05, .86), (0, s * .41, .4), (0, .85, 0), WOOD2)
add('crate', ao=.4, ground=0, solid=b)
b = MB()
b.box((1.1, .7, .5), (0, 0, .27), col=RED), b.box((1.16, .76, .1), (0, 0, .06), col=IRON)
for x in (-.42, .42):
    b.box((.12, .76, .56), (x, 0, .3), col=BRASS)
add('chest', ao=.3, ground=0, solid=b)
b = MB()
for i in range(7):
    a = i / 6 * math.pi
    b.box((1.1, .19, .06), (0, -.35 * math.cos(a) + .35, .26 * math.sin(a)), (a + math.pi / 2, 0, 0), RED)
for x in (-.42, .42):
    b.path([(x, .35 - .37 * math.cos(i / 8 * math.pi), .29 * math.sin(i / 8 * math.pi)) for i in range(9)], .06, BRASS, 5)
b.box((.2, .08, .22), (0, -.04, -.02), col=BRASS)
add('lid', ao=0, ground=None, solid=b)
b = MB()
gear(b, 0, 0, 0, .5, (math.pi / 2, 0, 0), BRASS)
add('cog', ao=0, ground=None, solid=b)
b = MB()                                        # post with an arm that holds a sack of coal over the roofs
b.tube((0, 2.6, -.3), (0, 2.6, 7.4), .13, .1, WOOD2, 8), b.tube((0, 2.7, 7.0), (0, -.3, 7.0), .08, .06, WOOD, 7), b.tube((0, 2.6, 5.6), (0, 1.3, 7.0), .06, col=WOOD, n=6)
b.tube((0, -.2, 7.0), (0, -.2, 6.5), .02, col=IRON, n=5)
b.box((.1, .6, .3), (0, 2.45, 4.6), col=RED)
add('hook', ao=.4, ground=-.3, solid=b)
done('places')
