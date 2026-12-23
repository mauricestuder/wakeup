"""How the land gets worse: the same cottage alive, empty and burnt, what stands around it, and layers for the station halls. Used in every world."""
from lib import *

reset(21)
WOOD, WOOD2, CREAM, RED = rgb('#a5744a'), rgb('#5f4028'), rgb('#ecdcb4'), rgb('#b23a2a')
GREY, GREY2, DARK, SOOT = rgb('#8b8478'), rgb('#6a645c'), rgb('#1c1a22'), rgb('#2e2a30')
IRON, BONE, LAMP, EMBER = rgb('#3c4147', .6), rgb('#e6dcc4'), rgb('#ffcf80'), rgb('#ff7a2a')
LEAF, LEAF2, PINK, YEL, BLUE = rgb('#4f9a3c'), rgb('#7cc04a'), rgb('#f6757a'), rgb('#f0c93e'), rgb('#35688f')
rnd = random.Random(8)


def tint(c, k=.12):
    f = 1 + (rnd.random() - .5) * 2 * k
    return tuple(v * f for v in c[:3]) + (c[3],)


def cottage(b, g, how):
    """7 x 4.6, the door looks at the track"""
    w, d, h, hr = 6.4, 4.6, 2.9, 2.0
    wall, roof = {'new': (rgb('#f2e4c0'), rgb('#b8452f')), 'old': (rgb('#a59c86'), rgb('#6e5048')), 'burnt': (rgb('#4a4044'), SOOT)}[how]
    n = 12
    for i in range(n):
        x = -w / 2 + (i + .5) * w / n
        k = 1 if how != 'burnt' else max(.3, .75 + .4 * math.sin(i * 1.3) - (.3 if i > 7 else 0))
        b.box((w / n - .02, .3, h * k + .4), (x, -d / 2, h * k / 2 - .2), col=tint(wall)), b.box((w / n - .02, .3, h * min(1, k + .2) + .4), (x, d / 2, h * min(1, k + .2) / 2 - .2), col=tint(wall))
    for x in (-w / 2, w / 2):
        k = 1 if how != 'burnt' or x < 0 else .45
        b.box((.3, d, h * k + .4), (x, 0, h * k / 2 - .2), col=wall)
        if k == 1:
            for s in (1, -1):
                b.quad([(x + s * .01, -d / 2, h), (x + s * .01, d / 2, h), (x + s * .01, 0, h + hr * .95)][::s], wall, False)
    L, ov = math.hypot(d / 2 + .4, hr), .4
    for s in (-1, 1):
        for i in range(5):
            for k in range(6):
                if how == 'old' and (i, k) in ((2, 3), (3, 3), (2, 4), (1, 1)) and s < 0:
                    continue
                if how == 'burnt' and (k > 1 or i > 3 and s < 0):
                    continue
                t = (i + .5) / 5
                b.box(((w + .8) / 6 - .02, L / 5 + .06, .12), (-(w + .8) / 2 + (k + .5) * (w + .8) / 6, s * (d / 2 + ov) * (1 - t), h + hr * t), (-s * math.atan2(hr, d / 2 + ov) + (rnd.uniform(-.12, .12) if how == 'old' else 0), 0, 0), tint(roof, .18))
    if how != 'new':                                    # it is dark in there, and one sees the beams
        b.box((w - .5, .2, h + 1), (0, .3, h / 2 + .4), col=DARK) if how == 'old' else 0
        for x in (-1.6, .4, 2.2):
            for s in (-1, 1):
                q = 1 if how == 'old' or x < 1 else .6
                b.tube((x, s * (d / 2 + .1), h * q), (x + (.3 if q < 1 else 0), 0, (h + hr - .1) * q), .1, col=SOOT if how == 'burnt' else WOOD2, n=5)
    y = -d / 2 - .18
    for x in (-2, 2):
        if how == 'burnt' and x > 0:
            continue
        b.box((1.2, .12, 1.3), (x, y, 1.75), col=CREAM if how == 'new' else GREY2)
        if how == 'new':
            g.box((.95, .14, 1.05), (x, y - .02, 1.75), col=LAMP), b.box((.07, .2, 1.05), (x, y - .02, 1.75), col=CREAM), b.box((.95, .2, .07), (x, y - .02, 1.75), col=CREAM)
            b.box((1.3, .4, .25), (x, y - .2, 1.0), col=WOOD)
            for i in range(6):
                b.ico(.16, (x - .5 + i * .2, y - .25, 1.22), 1, (PINK, YEL, LEAF)[i % 3], False)
            for s in (-1, 1):
                b.box((.4, .1, 1.25), (x + s * .85, y, 1.75), col=rgb('#3e8948'))
        else:
            b.box((.95, .14, 1.05), (x, y - .02, 1.75), col=DARK)
            if how == 'old':
                for z, r in ((1.45, .16), (1.8, -.12), (2.1, .06)):
                    b.box((1.5, .08, .22), (x, y - .13, z), (0, r, 0), tint(WOOD, .2))
    b.box((1.3, .12, 2.2), (0, y, 1.1), col=CREAM if how == 'new' else GREY2)
    if how == 'new':
        b.box((1.0, .16, 2.0), (0, y - .03, 1.0), col=rgb('#3a6f9a')), b.ball(.07, (.35, y - .14, 1.0), col=YEL, n=6)
        b.box((.75, .75, 2), (1.9, .7, 4.7), col=rgb('#b0664a')), b.box((.95, .95, .2), (1.9, .7, 5.7), col=CREAM)
        for i, (x, z, r) in enumerate(((2.0, 6.2, .3), (2.3, 6.9, .45), (2.8, 7.8, .6))):
            b.ico(r, (x, .7, z), 1, rgb('#f2f4f6'), False)
        b.box((1.4, 1.2, .1), (0, y - .6, .03), col=CREAM)
    else:
        b.box((1.0, .16, 2.0), (0, y - .03, 1.0), col=DARK)
        if how == 'old':
            b.box((.95, .1, 1.95), (.62, y - .42, .95), (0, .06, -1.0), rgb('#4d6a78')), b.box((.75, .75, 1.3), (1.9, .7, 4.4), col=rgb('#7a5a50'))
            for i in range(16):                         # ivy
                b.ico(rnd.uniform(.2, .38), (-3.1 + rnd.random() * 1.0, y - .05, rnd.random() * 3), 1, tint(rgb('#4c6a34'), .2), False, rock_fn(i))
        else:
            b.box((.7, .7, 5.6), (1.9, .7, 2.6), col=SOOT)
            for i in range(12):
                b.box((rnd.uniform(.4, 1.5), .16, .16), (rnd.uniform(-1, 3.4), y - rnd.random() * 1.2, .12 + rnd.random() * .3), (rnd.uniform(-.4, .4), rnd.uniform(-.5, .5), rnd.uniform(-1, 1)), SOOT)
            for i in range(9):
                g.ico(rnd.uniform(.07, .16), (rnd.uniform(-.6, 3), y - rnd.random() * .5, .15 + rnd.random() * .8), 0, EMBER, False)
            for i, (x, z, r) in enumerate(((1.2, 4.6, .4), (1.6, 5.7, .6), (2.4, 7.1, .85), (3.5, 8.8, 1.15), (5.0, 10.8, 1.5))):
                b.ico(r, (x, .6, z), 1, mix(rgb('#2a262e'), rgb('#5a5660'), i / 5), False, rock_fn(i))


for how in ('new', 'old', 'burnt'):
    b, g = MB(), MB()
    cottage(b, g, how)
    add('x_cottage_' + how, ao=1.2, ground=0, solid=b, **({} if how == 'old' else {'glow': g}))

b = MB()                                        # clean clothes in the wind
for x in (-2, 2):
    b.tube((x, 0, -.1), (x, 0, 2.1), .07, col=WOOD2, n=6)
b.tube((-2, 0, 2), (2, 0, 2), .025, col=CREAM, n=4)
for x, w, h, c in ((-1.4, .8, 1.0, rgb('#f4f0e8')), (-.4, .6, .8, BLUE), (.45, .7, 1.05, PINK), (1.4, .8, .75, YEL)):
    b.box((w, .05, h), (x, .02, 2 - h / 2), (.08, 0, 0), c)
add('x_laundry', ao=.2, ground=0, solid=b)


def cow(b, col, dead=False):
    b.box((1.7, .75, .85), (0, 0, 1.05), col=col), b.box((.6, .78, .5), (-.2, 0, 1.12), col=rgb('#3a2a28')), b.box((.55, .45, .5), (1.05, 0, 1.3), col=col), b.box((.25, .46, .3), (1.32, 0, 1.2), col=PINK)
    for x in (-.65, .65):
        for y in (-.25, .25):
            b.box((.2, .2, .75), (x, y, .35), col=col)
    for s in (-1, 1):
        b.box((.12, .3, .1), (.95, s * .32, 1.55), col=BONE)


b = MB()
cow(b, rgb('#f4f0e8'))
add('x_cow', ao=.4, ground=0, solid=b)


def wheel(b, x, y, z, r, rot=(math.pi / 2, 0, 0), gap=False):
    M = Matrix.Translation((x, y, z)) @ Euler(rot).to_matrix().to_4x4()
    for i in range(10):
        a = i * math.tau / 10
        if gap and i in (2, 3):
            continue
        b.box((r * .66, .12, .13), (r * math.cos(a), r * math.sin(a), 0), (0, 0, a + math.pi / 2), WOOD2, M=M)
        if i % 2:
            b.box((r, .07, .07), (r / 2 * math.cos(a), r / 2 * math.sin(a), 0), (0, 0, a), WOOD, M=M)


b = MB()                                        # a stall with fruit
b.box((2.8, 1.0, .12), (0, 0, 1.0), col=WOOD)
for x in (-1.3, 1.3):
    b.box((.12, .9, 1.0), (x, 0, .5), col=WOOD2), b.tube((x, -.45, 1), (x, -.45, 2.4), .05, col=WOOD2, n=5), b.tube((x, .45, 1), (x, .45, 2.7), .05, col=WOOD2, n=5)
for i in range(8):
    b.box((.38, 1.5, .08), (-1.33 + i * .38, 0, 2.58), (.28, 0, 0), RED if i % 2 else CREAM)
for i in range(16):
    b.ico(.15, (-1.15 + (i % 8) * .33, -.25 + (i // 8) * .4, 1.18), 1, (RED, YEL, rgb('#f77622'), LEAF2)[i // 2 % 4], False)
add('x_stall', ao=.5, ground=0, solid=b)

b = MB()                                        # a cart that nobody came back for
M = Matrix.Translation((0, 0, .75)) @ Matrix.Rotation(.36, 4, 'Y')
for i in range(5):
    b.box((3, .24, .1), (0, -.5 + i * .25, 0), col=tint(GREY, .15), M=M)
for y in (-.62, .62):
    b.box((3, .08, .5), (0, y, .3), col=tint(GREY2), M=M)
wheel(b, -.8, -.8, .75, .7), wheel(b, 1.6, -1.2, .12, .7, (0, .1, .4), True)
b.box((1.8, .1, .1), (-2.2, 0, 1.2), (0, .3, 0), GREY2), b.box((.7, .6, .5), (.9, -1.5, .2), (0, .5, .4), WOOD), b.ball(.3, (2.4, -.6, .2), col=rgb('#9a5a44'), n=8)
add('x_cart', ao=.5, ground=0, solid=b)

b = MB()                                        # graves
for i, (x, y, r) in enumerate(((-1.8, 0, .06), (-.5, .3, -.1), (.8, -.1, .03), (2, .3, -.2))):
    b.ico(1, (x, y - .3, .05), 1, rgb('#6e5a44'), False, lambda p: V((p.x * .42, p.y * .85, p.z * .22)))
    b.box((.14, .12, 1.3), (x, y + .5, .6), (0, r, 0), GREY2), b.box((.7, .12, .14), (x + r * .3, y + .5, .92), (0, r, 0), GREY2)
b.box((.4, .34, .3), (.8, .3, 1.35), col=rgb('#7a4a32')), b.lathe([(.36, 1.26), (.36, 1.3)], Matrix.Translation((.8, .4, 0)), rgb('#7a4a32'), 10)
add('x_graves', ao=.3, ground=0, solid=b)

b = MB()                                        # raiders lived here: a torn tent, a flag, a cold fire
for s in (-1, 1):
    b.sheet(lambda u, v: V((-1.6 + 3.2 * u, s * 1.1 * (1 - v), 2.0 * v - .2 * math.sin(u * 3.1))), 7, 3, lambda u, v, p: DARK if s < 0 and .42 < u < .6 and v < .7 else rgb('#8a7a5c') if int(u * 7) % 2 else rgb('#75664c'))
b.tube((-1.7, 0, 0), (-1.7, 0, 2.2), .06, col=WOOD2, n=5), b.tube((1.7, 0, 0), (1.7, 0, 2.2), .06, col=WOOD2, n=5)
b.tube((2.8, .2, 0), (2.8, .2, 3.9), .07, col=WOOD2, n=5), b.box((1.3, .05, .9), (3.45, .2, 3.4), col=DARK), b.box((.4, .08, .36), (3.45, .16, 3.45), col=BONE), b.box((.24, .08, .16), (3.45, .16, 3.2), col=BONE)
for x in (-.1, .1):
    b.box((.09, .1, .1), (3.45 + x, .14, 3.46), col=DARK)
for i in range(7):
    a = i * .9
    b.ico(.17, (.2 + .5 * math.cos(a), -1.9 + .5 * math.sin(a), .08), 1, GREY2, False)
for a in (.3, 1.4, 2.5):
    b.box((.9, .14, .14), (.2, -1.9, .16), (0, 0, a), SOOT)
b.box((.6, .5, .5), (-1.3, -1.6, .25), (0, 0, .4), WOOD), b.lathe([(.2, 0), (.24, .3), (.2, .65)], Matrix.Translation((1.5, -1.6, 0)), WOOD2, 8)
add('x_camp', ao=.5, ground=0, solid=b)

b = MB()                                        # sharp stakes and wire
for i in range(7):
    x = -2.4 + i * .8
    b.tube((x, .5, -.1), (x + rnd.uniform(-.15, .15), -.75, 1.45), .1, .01, tint(GREY2, .2), 6)
    b.tube((x + .3, -.5, -.1), (x + .3, .7, 1.2), .09, .01, tint(WOOD2, .2), 6) if i % 2 else 0
b.tube((-2.7, 0, .65), (2.8, 0, .7), .11, col=WOOD2, n=6), b.ico(.2, (.8, -.72, 1.4), 1, BONE, False), b.box((.2, .1, .1), (.8, -.9, 1.36), col=DARK)
add('x_stakes', ao=.4, ground=0, solid=b)

b = MB()                                        # another train did not make it
M = Matrix.Translation((0, 0, 1.1)) @ Matrix.Rotation(-.5, 4, 'X') @ Matrix.Rotation(.1, 4, 'Y')
b.box((8, 2.4, .3), (0, 0, -.9), col=SOOT, M=M)
for i in range(16):
    if i in (5, 6, 11):
        continue
    b.box((.46, .14, 2.3 - (.8 if i in (4, 7, 12) else 0)), (-3.75 + i * .5, -1.2, .3 - (.4 if i in (4, 7, 12) else 0)), col=tint(rgb('#6a4038') if i % 4 else rgb('#7f5a40'), .2), M=M)
b.box((8, .14, 2.3), (0, 1.1, .3), col=DARK, M=M)
for i in range(8):
    if i not in (3, 5):
        b.box((.96, 2.5, .14), (-3.5 + i, 0, 1.5), col=tint(GREY2, .2), M=M)
for x in (-2.8, -1.7, 1.7, 2.8):
    b.cone(.45, .45, .16, (x, -1.0, -1.25), (math.pi / 2, 0, 0), IRON, 12, M=M)
for i in range(10):
    b.ico(rnd.uniform(.2, .45), (4 + rnd.uniform(-.6, 1.4), rnd.uniform(-1.8, .6), .12), 1, tint(GREY2, .2), False, rock_fn(i))
for i in range(18):
    b.ico(rnd.uniform(.18, .36), (-3.8 + rnd.random() * 2.2, -1.5 - rnd.random() * .3, .3 + rnd.random() * 1.4), 1, tint(rgb('#5a6e34'), .2), False, rock_fn(i))
add('x_wreck', ao=1, ground=0, solid=b)

b = MB()                                        # a tree without a leaf, with crows in it
bark = grain('#5e5450', '#38323a', 4)
b.path([(0, 0, -.3), (.15, 0, 1.6), (-.15, .1, 3.2), (.3, 0, 5.0)], lambda t: .32 - .22 * t, bark, 8)
for k in range(7):
    a, z = k * 2.2, 1.7 + k * .45
    c, s = math.cos(a), math.sin(a) * .6
    b.path([(0, 0, z), (.9 * c, .9 * s, z + .5), (1.7 * c, 1.7 * s, z + .5), (2.3 * c, 2.3 * s, z + 1.3)], lambda t: .13 - .11 * t, bark, 5)
for x, z in ((1.0, 4.15), (-1.55, 3.45)):
    b.ball(.17, (x, -.1, z), (1.5, .8, 1), DARK, 7), b.ball(.1, (x + .22, -.1, z + .15), col=DARK, n=6), b.box((.12, .04, .05), (x + .35, -.1, z + .14), col=YEL)
add('x_tree', ao=.5, ground=0, solid=b)

b = MB()                                        # bones
b.ball(.3, (-.5, 0, .28), (1.1, .9, .95), BONE, 9), b.box((.2, .4, .16), (-.72, 0, .1), col=BONE)
for s in (-1, 1):
    b.box((.08, .12, .12), (-.77, s * .11, .33), col=DARK)
for i in range(5):
    b.path([(.1 + i * .2, -.3, .02), (.1 + i * .2, -.3, .38), (.1 + i * .2, 0, .52), (.1 + i * .2, .3, .38), (.1 + i * .2, .3, .02)], .035, BONE, 5)
b.tube((-.1, 0, .5), (1.1, 0, .5), .045, col=BONE, n=5), b.tube((.6, -.7, .06), (1.4, -.6, .06), .05, col=BONE, n=5)
add('x_bones', ao=.2, ground=0, solid=b)

b = MB()                                        # a fence that fell over
for x, r in ((-1.5, .3), (0, -.15), (1.5, .8)):
    b.box((.14, .14, 1.2), (x, 0, .45), (0, r, 0), tint(GREY))
b.box((1.9, .06, .16), (-.7, -.08, .6), (0, .28, 0), tint(GREY)), b.box((2.4, .06, .16), (.9, -.3, .06), (0, 0, .3), tint(GREY2))
add('x_fence', ao=.3, ground=0, solid=b)

# ---- layers for the halls: every piece is 10 m long, _a has two windows (x -2.35 and 2.35), _b has the door
WY, PL = 6.55, .97


def shut(b):
    """no light behind the door any more"""
    b.box((2.6, .1, 2.9), (0, WY + .14, 2.45), col=DARK)


for kind in ('a', 'b'):
    W = (-2.35, 2.35) if kind == 'a' else (-3.5, 3.5)
    ww = 1.6 if kind == 'a' else .75
    b = MB()                                    # alive: flags, flowers, luggage
    for i in range(11):
        x = -4.8 + i * .96
        z = (7.55 if kind == 'a' else 8.7) - .5 * math.sin((i + .5) / 11 * math.pi)
        b.quad([(x, WY - .3, z), (x + .7, WY - .3, z), (x + .35, WY - .3, z - .62)], (RED, YEL, BLUE, LEAF2)[i % 4], False), b.quad([(x + .35, WY - .3, z - .62), (x + .7, WY - .3, z), (x, WY - .3, z)], (RED, YEL, BLUE, LEAF2)[i % 4], False)
    for x in W:
        b.box((ww * 1.7, .45, .3), (x, WY - .1, 4.0), col=WOOD)
        for i in range(int(ww * 5)):
            b.ico(.2, (x - ww * .75 + i * .32, WY - .2, 4.27), 1, (PINK, LEAF, YEL, LEAF2)[i % 4], False)
    for x in (-4.7, 4.7) if kind == 'a' else (-1.9, 1.9):
        b.lathe([(.25, PL), (.36, PL + .6), (.3, PL + .62)], Matrix.Translation((x, 5.4, 0)), RED, 10), b.ico(.55, (x, 5.4, PL + 1.05), 1, LEAF, False, rock_fn(4)), b.ico(.2, (x - .2, 4.95, PL + 1.2), 1, PINK, False), b.ico(.18, (x + .25, 4.98, PL + .95), 1, YEL, False)
    add('x_live_' + kind, ao=.3, ground=None, solid=b)
    b = MB()                                    # empty: boards over the windows, cracks, dust, plants
    for x in W:
        b.box((ww * 1.9, .1, 2.4), (x, WY + .1, 5.7), col=rgb('#3a4048'))
        for z, r in ((4.7, .1), (5.4, -.13), (6.1, .07), (6.9, -.05)):
            b.box((ww * 2.1, .12, .34), (x, WY - .06, z), (0, r, 0), tint(WOOD, .22))
    for i in range(16):
        x = rnd.uniform(-4.9, 4.9)
        b.ico(rnd.uniform(.15, .4), (x, WY - .1 - rnd.random() * .3, PL + .1 + rnd.random() * .5), 1, tint(rgb('#5a6e34'), .2), False, rock_fn(i))
    for i in range(10):
        b.box((.4, .3, .03), (rnd.uniform(-4.6, 4.6), rnd.uniform(3, 6), PL + .05), (0, 0, rnd.random() * 3), rgb('#d8d0ba'))
    if kind == 'b':
        shut(b)
        for z, r in ((1.9, .12), (2.7, -.1), (3.5, .06)):
            b.box((3.2, .12, .34), (0, WY + .06, z), (0, r, 0), tint(WOOD, .22))
    for x, z in ((-.2, 7.6), (4.0, 3.2)) if kind == 'a' else ((4.6, 4.2),):
        for k in range(4):
            b.box((.07, .1, .75), (x + (k % 2) * .25, WY - .02, z - k * .55), (0, .5 if k % 2 else -.5, 0), rgb('#2a262e'))
    add('x_old_' + kind, ao=.4, ground=None, solid=b)
    b, g = MB(), MB()                           # raided: broken glass, soot, a skull on the wall
    for x in W:
        b.box((ww * 1.9, .1, 2.5), (x, WY + .1, 5.75), col=DARK)
        for i in range(5):
            b.cone(.24, .01, .8, (x - ww * .8 + i * ww * .4, WY - .02, 4.75 if i % 2 else 6.75), (0 if i % 2 else math.pi, 0, 0), rgb('#8fb0c0'), 3)
        b.box((ww * 1.5, .06, 1.2), (x, WY + .16, 7.7), col=SOOT), b.box((ww * .9, .06, .8), (x + .1, WY + .14, 8.5), col=SOOT)
    if kind == 'a':
        b.ball(.62, (0, WY + .1, 3.1), (1, .12, .9), RED, 12), b.box((.6, .1, .36), (0, WY + .06, 2.5), col=RED)
        for x in (-.23, .23):
            b.box((.24, .12, .24), (x, WY - .02, 3.1), col=DARK)
        for r in (-.7, .7):
            b.box((2.0, .08, .16), (0, WY + .14, 2.75), (0, r, 0), RED)
    else:
        shut(b)
        b.box((1.2, .12, 2.4), (-.9, WY - .3, 2.1), (0, .12, -.7), WOOD2)
    for i in range(9):
        b.box((rnd.uniform(.4, 1.1), .3, .14), (rnd.uniform(-4.5, 4.5), rnd.uniform(3.2, 5.6), PL + .12 + rnd.random() * .15), (rnd.uniform(-.3, .3), rnd.uniform(-.4, .4), rnd.random() * 3), tint(WOOD2, .2))
    b.box((.9, .8, .8), (3.9, 4.4, PL + .35), (.3, .5, .3), WOOD), b.lathe([(.3, 0), (.36, .4), (.3, .85)], Matrix.Translation((-4.0, 4.6, PL + .36)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), WOOD2, 9)
    for i in range(5):
        g.ico(.1, (3.2 + rnd.random() * 1.2, 3.8 + rnd.random() * .3, PL + .1), 0, EMBER, False)
    add('x_raid_' + kind, ao=.5, ground=None, solid=b, glow=g)
    b, g = MB(), MB()                           # dead: a wall of junk against the way out, claw marks, bones, slime in the cracks
    for x in W:
        b.box((ww * 1.9, .1, 2.5), (x, WY + .1, 5.75), col=DARK)
        for z, r in ((4.8, .5), (6.0, -.45)):
            b.box((ww * 2.2, .12, .3), (x, WY - .06, z), (0, r, 0), tint(GREY2, .2))
        for s in (-1, 1):
            g.box((.13, .1, .09), (x + .2 + s * .13, WY + .02, 5.35), col=rgb('#fee761'))
    if kind == 'b':
        shut(b)
    for i in range(15):
        x = -4.6 + i * .66
        b.box((rnd.uniform(.7, 1.2), .5, rnd.uniform(.5, .9)), (x, 5.9 + rnd.random() * .3, PL + .3 + (i * 7 % 3) * .55), (rnd.uniform(-.2, .2), rnd.uniform(-.4, .4), rnd.uniform(-.3, .3)), tint((WOOD2, GREY2, GREY, rgb('#5a3a3a'))[i % 4], .2))
    for i in range(6):
        x = -4.2 + i * 1.6
        b.tube((x, 5.6, PL), (x + rnd.uniform(-.3, .3), 4.7, PL + 1.5), .1, .01, tint(GREY2, .2), 6)
    for x, z in ((-.35, 7.7), (0, 7.7), (.35, 7.7)):
        b.box((.12, .1, 1.5), (x, WY - .02, z), (0, .25, 0), DARK)
    for x in (-3.4, 2.6):
        b.ball(.24, (x, 3.6, PL + .2), (1.1, .9, .95), BONE, 8), b.box((.3, .06, .08), (x, 3.36, PL + .24), col=DARK), b.tube((x + .4, 3.6, PL + .07), (x + 1.1, 3.8, PL + .07), .05, col=BONE, n=5)
    add('x_dead_' + kind, ao=.5, ground=None, solid=b, glow=g)
done('decay')
