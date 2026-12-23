"""The engine and the wagons. Every wagon is 7 m long, its floor is at 1.2 and the roof walk at 4.1.
'<name>' is the wagon, '<name>_front' the wall towards the camera that folds away when you are inside."""
from lib import *
from lib import _out

PART = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] in ('engine', 'wagons') else 'engine'
reset(4)
GREEN, GREEN2, RED, CREAM = rgb('#2f6a4a'), rgb('#24523a'), rgb('#b23a2a'), rgb('#ecdcb4')
BLACK, IRON, STEEL = rgb('#25282c', .5), rgb('#3c4147', .6), rgb('#8d969c', .8)
BRASS, WOOD, WOOD2 = rgb('#d9a13c', .9), rgb('#9a6a3e'), rgb('#6f4a2b')
BLUE, YEL, ORANGE, WHITE = rgb('#35688f'), rgb('#e0b040'), rgb('#d9742e'), rgb('#f3efe2')
HOT, LAMP = rgb('#ff8a2a'), rgb('#ffdf9a')
F, R0, L2, W2 = 1.2, 3.86, 3.5, 1.5
K, NF = 7 / 9, 19                               # the insides are drawn for 9 m and pushed together; boards of the floor
rnd = random.Random(2)


def tint(c, k=.12):
    f = 1 + (rnd.random() - .5) * 2 * k
    return tuple(v * f for v in c[:3]) + (c[3],)


def planks(b, x0, x1, y, z0, z1, col, w=.375, t=.09, holes=()):
    """Wall of upright boards along X. holes: (x0, x1, z0, z1) windows."""
    n = max(1, round((x1 - x0) / w))
    w = (x1 - x0) / n
    for i in range(n):
        x = x0 + (i + .5) * w
        segs = [(z0, z1)]
        for h in holes:
            if h[0] < x < h[1]:
                segs = [s for a, c in segs for s in ((a, min(c, h[2])), (max(a, h[3]), c)) if s[1] - s[0] > .02]
        for a, c in segs:
            b.box((w - .018, t, c - a), (x, y, (a + c) / 2), col=tint(col))


def window(b, gl, x0, x1, y, z0, z1, frame, lit=False):
    s = -.02 if y < 0 else .02
    for z in (z0, z1):
        b.box((x1 - x0 + .14, .15, .08), ((x0 + x1) / 2, y + s, z), col=frame)
    for x in (x0, (x0 + x1) / 2, x1):
        b.box((.07, .13, z1 - z0), (x, y + s, (z0 + z1) / 2), col=frame)
    gl.box((x1 - x0, .02, z1 - z0), ((x0 + x1) / 2, y, (z0 + z1) / 2), col=(.75, .9, 1, 1))


def chassis(b, l=L2):
    b.box((l * 2, .34, .3), (0, -.75, .88), col=IRON)
    b.box((l * 2, .34, .3), (0, .75, .88), col=IRON)
    for x in (-l, l):
        b.box((.16, 2.9, .34), (x, 0, .95), col=RED)
        s = 1 if x > 0 else -1
        for y in (-.9, .9):
            b.tube((x, y, .95), (x + s * .3, y, .95), .07, col=STEEL)
            b.tube((x + s * .3, y, .95), (x + s * .36, y, .95), .19, col=IRON, n=12)
    for x in (-l + 1.6, l - 1.6):
        for y in (-1.12, 1.12):
            b.box((2.3, .1, .26), (x, y, .62), col=IRON)
            for q in (-.7, .7):
                b.tube((x + q, y - .08, .52), (x + q, y + .08, .52), .16, col=STEEL, n=10)
            for k in range(3):
                b.box((.5 - k * .1, .13, .05), (x, y, .72 + k * .05), col=STEEL)
    b.box((1.3, .9, .4), (0, -.7, .62), col=BLACK)
    b.tube((-.5, .6, .6), (.5, .6, .6), .24, col=IRON, n=12)


def shell(b, gl, col, trim, roof, wins, front):
    """Floor, back wall, ends with doorways, roof. Returns nothing; the front wall goes into `front`."""
    chassis(b)
    for i in range(NF):
        b.box((2 * L2 / NF - .01, 2.9, .1), (-L2 + (i + .5) * 2 * L2 / NF, 0, F - .05), col=tint(WOOD, .15))
    planks(b, -L2, L2, W2 - .05, F, R0, col, holes=wins)
    planks(front[0], -L2, L2, -W2 + .05, F - .15, R0, col, holes=wins)
    for w in wins:
        window(b, gl, w[0], w[1], W2 - .05, w[2], w[3], trim)
        window(front[0], front[1], w[0], w[1], -W2 + .05, w[2], w[3], trim)
    for f, y in ((b, W2), (front[0], -W2)):
        s = 1 if y > 0 else -1
        for z in (F + .02, F + .82, R0 - .06):
            f.box((L2 * 2 + .04, .07, .12), (0, y + s * .02, z), col=trim)
        for x in (-L2 + .06, L2 - .06):
            f.box((.16, .12, R0 - F), (x, y - s * .02, (R0 + F) / 2), col=trim)
    for x in (-L2, L2):
        for y in (-1.02, 1.02):
            for k in (-.3, 0, .3):
                b.box((.09, .29, R0 - F), (x, y + k, (R0 + F) / 2), col=tint(col))
        b.box((.12, 1.24, .34), (x, 0, R0 - .16), col=col)
        for y in (-.6, .6):
            b.box((.16, .09, 2.3), (x, y, F + 1.15), col=trim)
    roofing(b, roof)
    s = L2 + .28                                 # ladder and gangway plate at the rear end
    b.box((.62, 1.7, .07), (-s, 0, F - .05), col=STEEL)
    ladder(b, -s, F, 4.35)


def ladder(b, x, z0, z1, y=.62):
    for q in (-.2, .2):
        b.tube((x + q, y, z0), (x + q, y, z1), .035, col=STEEL, n=6)
    for i in range(int((z1 - z0) / .33)):
        b.tube((x - .2, y, z0 + .2 + i * .33), (x + .2, y, z0 + .2 + i * .33), .025, col=STEEL, n=5)


def roofing(b, col, l=L2):
    N = 8
    pts = [(-1.68 + 3.36 * i / N, R0 + .2 * (1 - (abs(i - N / 2) / (N / 2)) ** 2.2)) for i in range(N + 1)]
    for i in range(N):
        (y0, z0), (y1, z1) = pts[i], pts[i + 1]
        a = math.atan2(z1 - z0, y1 - y0)
        for k in range(6):
            b.box((l / 3 - .015, math.hypot(y1 - y0, z1 - z0) + .01, .07), (-l + l / 6 + k * l / 3, (y0 + y1) / 2, (z0 + z1) / 2), (a, 0, 0), tint(col, .07))
    for y in (-.3, 0, .3):
        b.box((l * 2, .25, .05), (0, y, 4.09), col=tint(WOOD, .1))
    for y in (-1.68, 1.68):
        b.box((l * 2 + .1, .08, .12), (0, y, R0), col=IRON)


def lamp(b, g, x, y=.2, z=3.6):
    b.tube((x, y, z + .25), (x, y, z), .02, col=IRON, n=5)
    b.cone(.2, .06, .14, (x, y, z), col=BRASS, n=10)
    g.ball(.1, (x, y, z - .1), col=LAMP, n=8)


def wagon(name, col, trim, roof, wins, fill):
    if PART != 'wagons':
        return
    b, g, gl, fr, fg = MB(), MB(), MB(), MB(), MB()
    shell(b, gl, col, trim, roof, wins, (fr, fg))
    lamp(b, g, -1.75), lamp(b, g, 1.75)
    old = [set(m.bm.verts) for m in (b, g, gl)]
    fill(b, g, gl, fr)
    for m, o in zip((b, g, gl), old):
        for v in m.bm.verts:
            if v not in o:
                v.co.x *= K
    ms = {'solid': b, 'glow': g, **({'glass': gl} if wins else {})}
    add(name, ao=1.1, strength=.8, ground=0, rays=16, **ms)
    add(name + '_front', ao=.6, strength=.6, ground=0, rays=14, **({'solid': fr, 'glass': fg} if wins else {'solid': fr}))


def crate(b, x, y, z, s=.6, col=WOOD):
    b.box((s, s, s), (x, y, z + s / 2), col=tint(col))
    for q in (-1, 1):
        for k in (.06, s - .06):
            b.box((s + .04, .05, .09), (x, y + q * s / 2, z + k), col=WOOD2)
        b.box((.09, .05, s), (x - s / 2 + .05, y + q * s / 2, z + s / 2), col=WOOD2)
        b.box((.09, .05, s), (x + s / 2 - .05, y + q * s / 2, z + s / 2), col=WOOD2)


def barrel(b, x, y, z, r=.3, h=.8, col=WOOD):
    b.lathe([(r * .82, z), (r, z + h * .3), (r, z + h * .7), (r * .82, z + h), (0.01, z + h)], Matrix.Translation((x, y, 0)), tint(col), 14)
    for k in (.18, .82):
        b.lathe([(r * .95, z + h * k - .04), (r * 1.02, z + h * k), (r * .95, z + h * k + .04)], Matrix.Translation((x, y, 0)), IRON, 14)


# ---------- engine: 11 m, cab at the back (x -5.5 to -2.2)
def engine():
    b, g, gl, fr = MB(), MB(), MB(), MB()
    X = Matrix.Rotation(math.pi / 2, 4, 'Y')
    b.box((11, .4, .34), (0, -.72, .98), col=IRON)
    b.box((11, .4, .34), (0, .72, .98), col=IRON)
    boil = [(.02, -2.5), (1.16, -2.5), (1.16, -.6), (1.06, -.5), (1.06, 3.1), (1.12, 3.12), (1.12, 4.5), (1.0, 4.62), (.02, 4.66)]
    M = Matrix.Translation((0, 0, 2.45)) @ X
    b.lathe(boil, M, lambda p: BLACK if p.x > 3.1 else GREEN, 28)
    for x in (-2.42, -.62, .6, 1.85, 3.08):
        b.lathe([(1.05, x - .06), (1.19 if x < -.5 else 1.1, x - .05), (1.19 if x < -.5 else 1.1, x + .05), (1.05, x + .06)], M, BRASS, 28)
    b.cone(.62, .56, .1, (4.7, 0, 2.45), (0, math.pi / 2, 0), IRON, 20)
    b.cone(.12, .1, .16, (4.8, 0, 2.45), (0, math.pi / 2, 0), BRASS, 12)
    for i in range(10):
        a = i * math.pi / 5
        b.ball(.045, (4.64, .85 * math.cos(a), 2.45 + .85 * math.sin(a)), col=BRASS, n=6)
    # chimney, domes, bell, whistle, headlamp
    b.lathe([(.42, 3.45), (.3, 3.65), (.27, 4.5), (.44, 4.85), (.47, 5.0), (.36, 5.02), (.3, 4.8)], Matrix.Translation((3.75, 0, 0)), lambda p: BRASS if p.z > 4.8 else BLACK, 20)
    b.lathe([(.5, 3.4), (.44, 3.6), (.44, 3.95), (.3, 4.15), (.01, 4.2)], Matrix.Translation((1.25, 0, 0)), BRASS, 20)
    b.lathe([(.44, 3.4), (.36, 3.6), (.36, 3.85), (.22, 4.0), (.01, 4.04)], Matrix.Translation((-.3, 0, 0)), GREEN2, 18)
    b.lathe([(.2, 3.75), (.14, 3.95), (.06, 4.05), (.01, 4.06)], Matrix.Translation((2.5, 0, 0)), BRASS, 14)
    for y in (-.24, .24):
        b.tube((2.5, y, 3.45), (2.5, y, 4.1), .03, col=IRON, n=6)
    b.tube((2.5, -.24, 4.1), (2.5, .24, 4.1), .03, col=IRON, n=6)
    b.cone(.3, .3, .34, (4.75, 0, 3.55), (0, math.pi / 2, 0), RED, 16)
    b.cone(.33, .33, .06, (4.93, 0, 3.55), (0, math.pi / 2, 0), BRASS, 16)
    g.cone(.25, .25, .05, (4.96, 0, 3.55), (0, math.pi / 2, 0), LAMP, 16)
    # running boards, cylinders, pipes, cow catcher
    for y in (-1.3, 1.3):
        b.box((6.9, .62, .08), (1.1, y, 1.62), col=RED)
        b.box((6.9, .06, .16), (1.1, y * 1.24, 1.6), col=BRASS)
        b.tube((2.9, y * .93, .92), (4.4, y * .93, .92), .36, col=GREEN, n=18)
        for x in (2.88, 4.42):
            b.tube((x - .05, y * .93, .92), (x + .05, y * .93, .92), .4, col=BRASS, n=18)
        b.path([(3.6, y * .93, 1.25), (3.6, y * .95, 1.9), (3.65, y * .8, 2.6), (3.7, y * .5, 3.2)], .11, IRON, 8)
        b.path([(-2.2, y * .85, 3.1), (0, y * .84, 3.05), (2, y * .84, 3.05), (4.3, y * .8, 2.95)], .035, BRASS, 6)
        b.box((.09, .3, 1.0), (-1.6, y * .95, 2.1), col=BRASS)
        for x in (-.9, .4, 1.7):
            b.tube((x, y * .93, 1.62), (x, y * .8, 2.2), .05, col=IRON, n=6)
    b.box((.3, 2.7, .5), (5.35, 0, 1.02), col=RED)
    for i in range(9):
        y = -1.2 + i * .3
        b.tube((5.45, y, .95), (6.35 - abs(y) * .55, y * .82, .2), .06, col=IRON, n=6)
    b.path([(5.55, -1.25, .24), (6.0, -.6, .2), (6.4, 0, .2), (6.0, .6, .2), (5.55, 1.25, .24)], .07, IRON, 6)
    # cab
    for i in range(9):
        b.box((.36, 2.9, .1), (-5.32 + i * .37, 0, F - .05), col=tint(WOOD2, .15))
    planks(b, -5.5, -2.2, 1.45, F, 4.0, GREEN, .41, holes=[(-4.7, -3.0, 2.5, 3.5)])
    planks(fr, -5.5, -2.2, -1.45, F - .15, 4.0, GREEN, .41, holes=[(-4.7, -3.0, 2.5, 3.5)])
    for f, y in ((b, 1.47), (fr, -1.47)):
        for z in (2.46, 3.54):
            f.box((1.84, .16, .09), (-3.85, y, z), col=BRASS)
        for x in (-4.72, -2.98):
            f.box((.09, .16, 1.1), (x, y, 3), col=BRASS)
        f.box((3.34, .14, .12), (-3.85, y, F), col=RED)
        f.box((.9, .13, .34), (-3.85, y, 1.95), col=BRASS)
        f.box((.8, .15, .24), (-3.85, y, 1.95), col=RED)
    for y in (-1.0, 1.0):
        b.box((.1, .9, 2.8), (-2.2, y * 1.02, 2.6), col=GREEN2)
    for i in range(7):
        a = -1 + i / 3
        b.box((4.0, .56, .08), (-3.95, a * 1.5, 4.24 - .16 * abs(a) ** 2.2), (-(a ** 3) * .25, 0, 0), RED)
    b.box((4.05, .1, .12), (-3.95, -1.76, 4.08), col=BRASS)
    b.box((4.05, .1, .12), (-3.95, 1.76, 4.08), col=BRASS)
    # firebox with door, gauges, levers
    b.box((.2, 1.3, 1.3), (-2.56, 0, 2.0), col=IRON)
    b.box((.1, .9, .66), (-2.68, 0, 1.75), col=BLACK)
    g.box((.06, .66, .42), (-2.73, 0, 1.75), col=HOT)
    for i, (y, z) in enumerate([(-.45, 2.85), (0, 3.0), (.45, 2.85)]):
        b.cone(.2, .2, .08, (-2.62, y, z), (0, math.pi / 2, 0), BRASS, 16)
        g.cone(.15, .15, .02, (-2.67, y, z), (0, math.pi / 2, 0), rgb('#fff0c8'), 14)
        b.box((.02, .02, .13), (-2.69, y, z + .04), (i * .6 - .6, 0, 0), RED)
    for y in (.75, .95):
        b.tube((-2.9, y, F), (-3.15, y, 2.3), .03, col=STEEL, n=6)
        b.ball(.07, (-3.15, y, 2.32), col=RED, n=8)
    b.box((.5, .5, .08), (-5.0, .95, 1.75), col=RED)
    b.box((.1, .5, .5), (-5.2, .95, 2.0), col=RED)
    b.tube((-5.0, .95, F), (-5.0, .95, 1.7), .05, col=IRON)
    lamp(b, g, -4.0, .3, 3.85)
    b.tube((-4.85, .5, 4.05), (-4.85, .5, 3.0), .03, col=CREAM, n=5), b.box((.3, .08, .1), (-4.85, .5, 2.98), col=RED)      # the rope of the whistle
    b.box((.62, 1.7, .07), (-5.78, 0, F - .05), col=STEEL)
    ladder(b, -5.78, F, 4.35)
    gl.box((1.7, .02, 1), (-3.85, 1.45, 3), col=(.75, .9, 1, 1))
    add('engine', ao=1.1, strength=.8, ground=0, rays=16, solid=b, glow=g, glass=gl)
    add('engine_front', ao=.6, strength=.6, ground=0, rays=14, solid=fr)
    # brass and armour for the stronger engines
    b = MB()
    for x in (0, 1.85, 3.3):
        b.lathe([(1.1, x - .16), (1.2, x - .12), (1.2, x + .12), (1.1, x + .16)], M, BRASS, 28)
    for y in (-1.62, 1.62):
        b.box((2.4, .1, .5), (.4, y, 1.9), col=GREEN2)
        b.box((2.3, .13, .1), (.4, y, 2.1), col=BRASS)
    add('engine_l2', ao=.6, ground=0, solid=b)
    b = MB()
    for s in (-1, 1):
        b.sheet(lambda u, v, s=s: V((6.7 - 1.3 * u - .5 * v * v, s * 1.75 * u, .15 + 1.5 * v)), 6, 5, lambda u, v, p: mix(STEEL, RED, 1 if v > .8 else 0))
        b.tube((5.4, s * .5, 1), (6.2, s * .5, .7), .08, col=IRON)
    b.lathe([(.31, 4.05), (.36, 4.1), (.31, 4.16)], Matrix.Translation((3.75, 0, 0)), RED, 18)
    for y in (-.5, .5):
        b.lathe([(.16, 3.4), (.13, 4.4), (.2, 4.55), (.14, 4.56)], Matrix.Translation((2.95, y, 0)), BRASS, 12)
    p = b.obj('p', 'solid', solid=.05)
    finish([p], ao=.6)
    e = group('engine_l3', [p]); e.location = (_out[0] * 7, 0, 0); _out[0] += 1



if PART == 'engine':
    engine()


# ---------- wheels and rods, drawn many times by the game
def wheel(name, r, spokes, w=.14, weight=False):
    b = MB()
    M = Matrix.Rotation(math.pi / 2, 4, 'X')
    b.lathe([(r * .82, -w / 2), (r, -w / 2), (r * 1.0, w * .3), (r * 1.09, w * .32), (r * 1.09, w / 2), (r * .82, w / 2), (r * .82, -w / 2)], M, IRON, 18, False)
    b.lathe([(.01, -w * .8), (r * .2, -w * .8), (r * .24, w / 2), (.01, w / 2)], M, RED, 8)
    for i in range(spokes):
        a = i * 2 * math.pi / spokes
        b.tube((0, 0, 0), (r * .86 * math.cos(a), 0, r * .86 * math.sin(a)), .05, .04, RED, 4)
    if weight:
        b.box((.6, .1, .3), (0, 0, -r * .62), col=RED)
        b.tube((0, .12, r * .45), (0, -.2, r * .45), .09, col=STEEL)
    add(name, ao=.4, strength=.5, ground=None, rays=12, solid=b)


if PART == 'engine':
    wheel('wheel', .42, 8)
    wheel('bigwheel', .72, 12, .16, True)
    b = MB()
    b.box((3.6, .08, .16), (0, 0, 0), col=STEEL)
    for x in (-1.75, 0, 1.75):
        b.tube((x, -.07, 0), (x, .07, 0), .14, col=BRASS, n=12)
    add('rod', ao=0, ground=None, solid=b)


# ---------- tender
def tender():
    b, fr, g = MB(), MB(), MB()
    chassis(b)
    for i in range(NF):
        b.box((2 * L2 / NF - .01, 2.9, .1), (-L2 + (i + .5) * 2 * L2 / NF, 0, F - .05), col=tint(WOOD2, .15))
    planks(b, -L2, L2, 1.45, F, 2.9, GREEN)
    planks(fr, -L2, L2, -1.45, F - .15, 2.2, GREEN)
    for f, y, z in ((b, 1.47, 2.9), (fr, -1.47, 2.2)):
        f.box((2 * L2 + .04, .16, .12), (0, y, z), col=BRASS)
        f.box((2 * L2 + .04, .16, .12), (0, y, F), col=RED)
        for x in (-3.4, -1.7, 0, 1.7, 3.4):
            f.box((.12, .16, z - F), (x, y, (z + F) / 2), col=GREEN2)
    b.box((5.4, .1, .5), (0, .1, F + .25), col=WOOD2)          # the box that holds the coal back
    for x in (-2.7, 2.7):
        b.box((.1, 1.3, .8), (x, .75, F + .4), col=WOOD2)
    b.box((.62, 1.7, .07), (-L2 - .28, 0, F - .05), col=STEEL)
    ladder(b, -L2 - .28, F, 4.35)
    barrel(b, -3.07, .9, F)
    b.tube((3.0, .9, F), (3.2, 1.3, 2.7), .03, col=WOOD)
    b.box((.3, .05, .4), (2.98, .88, F + .2), (0, .1, 0), STEEL)
    add('tender', ao=1.1, strength=.8, ground=0, rays=16, solid=b)
    add('tender_front', ao=.6, strength=.6, ground=0, solid=fr)
    b = MB()
    for i in range(75):
        x = rnd.uniform(-2.55, 2.55)
        y = rnd.uniform(.25, 1.3)
        z = rnd.random() * (1 - (abs(x) / 2.95) ** 3)
        k = rnd.uniform(.2, .34)
        b.ico(k, (x, y, z), 0 if z < .35 else 1, rgb('#1c1d22', .35) if i % 3 else rgb('#33353d', .5), False, rock_fn(i))
    add('coalheap', ao=.5, ground=None, rays=10, solid=b)


if PART == 'engine':
    tender()


# ---------- the six wagons
def sleeper(b, g, gl, fr):
    for x in (-2.9, 2.5):                                       # beds
        b.box((2.2, .95, .16), (x, .9, F + .5), col=WOOD2)
        b.box((2.1, .88, .2), (x, .9, F + .68), col=WHITE)
        b.box((1.45, .92, .1), (x + .33, .89, F + .8), col=RED if x < 0 else BLUE)
        b.ball(.28, (x - .78, .9, F + .84), (.8, 1.2, .45), WHITE, 10)
        for q in (-1.1, 1.1):
            b.box((.1, .98, 1.1 if q < 0 else .75), (x + q, .9, F + (.55 if q < 0 else .37)), col=WOOD)
    b.cone(.38, .36, 1.0, (-.2, .95, F + .5), col=BLACK, n=14)      # stove
    b.tube((-.2, .95, F + 1), (-.2, .95, 4.6), .1, col=IRON)
    b.cone(.2, .08, .15, (-.2, .95, 4.65), col=IRON, n=10)
    g.box((.3, .04, .2), (-.2, .58, F + .45), col=HOT)
    b.lathe([(.12, F + 1), (.17, F + 1.08), (.12, F + 1.22), (.03, F + 1.25)], Matrix.Translation((-.1, .95, 0)), BLUE, 12)
    b.box((1.9, 1.3, .03), (-.1, -.3, F + .015), col=RED)
    b.box((1.6, 1.05, .035), (-.1, -.3, F + .02), col=CREAM)
    b.box((1.2, .3, .06), (-.2, 1.25, 3.1), col=WOOD2)
    b.box((.8, .6, .07), (.82, 1.0, F + .8), col=WOOD), b.box((.12, .5, .8), (.82, 1.0, F + .4), col=WOOD2)      # table with the radio
    b.box((.74, .36, .5), (.82, 1.0, F + 1.09), col=RED), b.box((.62, .04, .3), (.82, .81, F + 1.15), col=CREAM)
    g.box((.5, .04, .07), (.82, .79, F + .94), col=LAMP)
    for i in range(4):
        b.box((.05, .05, .24), (.62 + i * .13, .79, F + 1.15), col=WOOD2)
    b.tube((1.1, 1.05, F + 1.3), (1.3, 1.05, F + 1.95), .02, col=STEEL, n=4)
    for i in range(6):
        b.box((.1, .22, .28), (-.6 + i * .13, 1.25, 3.27), col=[RED, BLUE, YEL, GREEN, CREAM, ORANGE][i])


wagon('sleeper', rgb('#a8412f'), CREAM, rgb('#4c5358'), [(-3.15, -2.0, 2.2, 3.2), (2.0, 3.15, 2.2, 3.2)], sleeper)


def storage(b, g, gl, fr):
    for x in (-3, 0, 3):
        for z in (F + .1, F + 1.1, F + 2.0):
            b.box((2.6, .75, .07), (x, 1.02, z), col=WOOD2)
        for q in (-1.3, 1.3):
            b.box((.08, .75, 2.1), (x + q, 1.02, F + 1.05), col=WOOD2)
    for x, z in ((-3.7, 0), (-2.9, 0), (-3.4, 1), (-2.4, 1), (2.4, 0), (3.2, 0), (3.8, 1), (.4, 1), (-.4, 2)):
        crate(b, x, 1.0, F + .13 + z * .97, .55 + rnd.random() * .12, (WOOD, YEL, ORANGE)[rnd.randrange(3)])
    for x in (-.7, 0, .7):
        barrel(b, x, 1.02, F + .13, .28, .72, rgb('#7c5a3a'))
    b.box((1.0, .7, .05), (3.6, -.6, F + .05), col=IRON)


wagon('storage', rgb('#8a6237'), WOOD2, rgb('#5c4a3a'), [], storage)


def workshop(b, g, gl, fr):
    b.box((3.4, .85, .12), (.3, .98, F + .9), col=WOOD)
    for x in (-1.2, 1.8):
        b.box((.14, .7, .85), (x, .98, F + .43), col=WOOD2)
    b.box((.5, .3, .22), (-.6, .8, F + 1.07), col=RED)              # vice
    b.box((.18, .4, .16), (-.6, .72, F + 1.22), col=STEEL)
    b.box((.7, .32, .2), (1.2, .95, F + 1.06), col=IRON)            # anvil
    b.cone(.16, .02, .4, (1.7, .95, F + 1.13), (0, math.pi / 2, 0), IRON, 10)
    b.box((3.0, .05, .95), (.3, 1.38, F + 1.75), col=WOOD2)
    for i in range(8):
        x = -.95 + i * .36
        b.box((.05, .05, .46), (x, 1.33, F + 1.75), col=WOOD if i % 2 else STEEL)
        b.box((.2, .07, .11), (x, 1.32, F + 2.0), col=STEEL if i % 2 else RED)
    vs = set(b.bm.verts)                                            # grindstone, with its crank
    b.cone(.55, .55, .12, (0, .95, F + 1.0), (math.pi / 2, 0, 0), rgb('#a39d8f'), 20)
    b.cone(.13, .13, .2, (0, .93, F + 1.0), (math.pi / 2, 0, 0), IRON, 10)
    b.box((.08, .06, .5), (.14, .8, F + 1.1), (0, .6, 0), RED)
    for v in b.bm.verts:
        if v not in vs:
            v.co.x = v.co.x / K - 3.1
    b.box((.7, .5, .6), (-3.1, .95, F + .3), col=WOOD2)
    b.box((1.1, .8, 1.1), (3.4, .95, F + .55), col=BLACK)            # forge
    g.box((.6, .04, .3), (3.4, .54, F + .7), col=HOT)
    b.tube((3.4, 1.0, F + 1.1), (3.4, 1.0, 4.7), .14, col=IRON)
    for i in range(3):
        b.cone(.2 - i * .04, .2 - i * .04, .06, (-2.2 + i * .28, 1.36, F + 1.9 - i * .2), (math.pi / 2, 0, 0), BRASS, 10)


wagon('workshop', BLUE, BRASS, rgb('#3e4a52'), [(-3.15, -2.0, 2.4, 3.3)], workshop)


def cannon(b, g, gl, fr):
    b.cone(.6, .5, .5, (0, .85, F + .25), col=IRON, n=18)
    b.tube((0, .85, F + .4), (0, .85, 4.2), .24, col=STEEL, n=14)
    b.cone(.72, .72, .2, (0, .9, 4.14), col=IRON, n=20)
    b.box((5.4, 1.5, .05), (0, -.85, 4.09), col=tint(WOOD, .1))
    for x in (-3.4, -2.6, 2.6, 3.4):
        for k in range(3):
            for q in range(3 - k):
                b.ball(.17, (x - .34 + q * .34 + k * .17, 1.1, F + .17 + k * .29), col=BLACK, n=10)
    for x in (-3, 3):
        b.box((1.5, .8, .06), (x, 1.1, F + .02), col=WOOD2)
    crate(b, -3.6, -.0 + 1.0, F + 1.0, .5, RED)
    b.box((1.0, .5, .5), (1.4, 1.1, F + .25), col=RED)
    b.tube((.8, .75, F + .5), (.8, .75, F + 1.2), .04, col=STEEL)
    b.cone(.25, .25, .05, (.8, .75, F + 1.22), col=BRASS, n=14)


wagon('cannon', rgb('#555f3e'), IRON, rgb('#3b4034'), [(-3.2, -2.3, 2.6, 3.1), (2.3, 3.2, 2.6, 3.1)], cannon)
b = MB()                                                            # the gun on the roof, turns around its origin
b.box((1.0, .16, .6), (-.1, -.42, .4), col=IRON)
b.box((1.0, .16, .6), (-.1, .42, .4), col=IRON)
M = Matrix.Translation((0, 0, .62)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
b.lathe([(.01, -.85), (.2, -.8), (.36, -.6), (.34, 0), (.27, .9), (.24, 1.5), (.32, 1.56), (.32, 1.75), (.2, 1.76), (.18, 1.3)], M, lambda p: BRASS if p.x > 1.52 or p.x < -.58 else BLACK, 18)
b.lathe([(.34, -.2), (.39, -.15), (.39, -.02), (.33, .03)], M, BRASS, 18)
if PART == 'wagons':
    add('gun', ao=.5, ground=None, solid=b)


def lookout(b, g, gl, fr):
    b.box((.9, .5, .9), (-3, 1.1, F + .45), col=WOOD2)
    b.box((1.6, .9, .1), (.2, .95, F + .9), col=WOOD)               # map table
    for x in (-.5, .9):
        b.box((.1, .7, .85), (x, .95, F + .43), col=WOOD2)
    b.box((1.2, .65, .02), (.2, .93, F + .97), col=CREAM)
    b.path([(-.25, .8, F + .99), (.1, 1.05, F + .99), (.4, .85, F + .99), (.7, 1.1, F + .99)], .015, RED, 4)
    b.tube((2.7, .6, F), (2.7, .6, 4.6), .06, col=STEEL)
    ladder(b, 2.7, F, 5.0, .8)
    b.box((1.6, .05, 1.0), (.2, 1.36, F + 1.75), col=CREAM)
    b.box((1.7, .04, 1.1), (.2, 1.38, F + 1.75), col=WOOD2)
    # crow's nest at the back of the roof, so that you can walk past it
    for x in (1.7, 3.5):
        for y in (.75, 1.45):
            b.box((.1, .1, 2.5), (x, y, 5.0), col=WOOD2)
    b.box((2.1, 1.1, .1), (2.6, 1.1, 5.5), col=WOOD)
    b.box((2.4, 1.4, .1), (2.6, 1.1, 6.9), col=RED)
    b.cone(1.0, .1, .4, (2.6, 1.1, 7.1), col=RED, n=4)
    for x in (1.7, 3.5):
        b.box((.1, .1, 1.4), (x, .65, 6.2), col=WOOD2)
        b.box((.1, .1, 1.4), (x, 1.55, 6.2), col=WOOD2)
    b.box((2.0, .08, .5), (2.6, .62, 5.8), col=CREAM)
    b.tube((2.3, .5, 6.15), (3.4, .3, 6.35), .08, .12, BRASS, 10)
    g.ball(.16, (1.7, .5, 6.6), col=LAMP, n=8)


wagon('lookout', rgb('#c98a35'), CREAM, rgb('#6a4a3a'), [(-3.2, -1.95, 2.3, 3.3), (1.95, 3.2, 2.3, 3.3)], lookout)


def greenhouse(b, g, gl, fr):
    LEAF, LEAF2, SOIL, FRUIT = rgb('#4f9a3c'), rgb('#7cc04a'), rgb('#4a3226'), rgb('#e2402f')
    for x, l in ((-2.6, 3.2), (2.6, 3.2)):
        b.box((l, .95, .62), (x, .92, F + .31), col=WOOD2)
        b.box((l - .16, .8, .06), (x, .92, F + .64), col=SOIL)
        for i in range(6):
            q = x - l / 2 + .32 + i * (l - .6) / 5
            h = .75 + rnd.random() * .55
            b.tube((q, .95, F + .6), (q, .95, F + .6 + h), .035, col=LEAF, n=5)
            for k in range(5):
                a = k * 2.4 + i
                b.ball(.2, (q + math.cos(a) * .15, .92 + math.sin(a) * .16, F + .72 + k * h / 5), (1, 1, .7), LEAF if k % 2 else LEAF2, 7)
            for k in range(3):
                a = k * 2.1 + i * 1.3
                b.ball(.085, (q + math.cos(a) * .2, .72 - abs(math.sin(a)) * .06, F + .82 + k * h / 4), col=FRUIT, n=8)
    barrel(b, 0, 1.0, F + .02, .36, .85, BLUE)
    b.tube((0, 1.0, F + .8), (0, 1.0, F + 1.3), .04, col=STEEL)
    for x in (-3.6, -1.2, 1.2, 3.6):                              # baskets under the roof
        b.tube((x, .6, 3.75), (x, .6, 3.3), .012, col=IRON, n=4)
        b.ball(.24, (x, .6, 3.15), (1, 1, .7), LEAF2, 8)
        b.ball(.14, (x + .16, .55, 3.0), (1, 1, 1.4), LEAF, 7)
    b.box((1.2, .5, .3), (0, -.2, F + .02 - .13), col=WOOD)


wagon('greenhouse', rgb('#5f9a6a'), CREAM, rgb('#4a7a5a'), [(-3.2, -1.2, 1.95, 3.45), (-.9, .9, 1.95, 3.45), (1.2, 3.2, 1.95, 3.45)], greenhouse)


def kitchen(b, g, gl, fr):
    b.box((2.0, .85, .95), (0, .97, F + .48), col=BLACK)           # range
    b.box((2.1, .92, .07), (0, .96, F + .98), col=STEEL)
    for x in (-.55, .55):
        b.box((.75, .05, .5), (x, .53, F + .45), col=IRON)
        g.box((.5, .04, .1), (x, .51, F + .3), col=HOT)
    b.lathe([(.02, 0), (.36, 0), (.4, .06), (.4, .42), (.44, .46), (.38, .47), (.37, .4), (.02, .4)], Matrix.Translation((-.5, .92, F + 1.02)), BRASS, 16)
    b.ball(.35, (-.5, .92, F + 1.4), (1, 1, .16), ORANGE, 12)
    b.lathe([(.02, 0), (.24, 0), (.3, .08), (.3, .16), (.02, .12)], Matrix.Translation((.5, .92, F + 1.02)), IRON, 14)
    b.tube((.5, .7, F + 1.12), (.5, .3, F + 1.2), .03, col=WOOD2)
    b.tube((.95, 1.2, F + 1), (.95, 1.2, 4.8), .15, col=IRON)
    b.cone(.26, .1, .18, (.95, 1.2, 4.85), col=IRON, n=10)
    b.box((2.4, .8, .1), (-2.9, .95, F + .9), col=CREAM)          # worktop
    b.box((2.3, .7, .86), (-2.9, .98, F + .43), col=WOOD)
    for i, c in enumerate((RED, YEL, ORANGE, GREEN)):
        b.ball(.12, (-3.7 + i * .26, .85, F + 1.05), col=c, n=8)
    b.box((.5, .32, .04), (-2.4, .8, F + .97), col=WOOD2)
    for x in (2.2, 3.6):                                          # table and stools
        b.cone(.22, .2, .5, (x, .3, F + .25), col=WOOD2, n=10)
    b.box((1.5, .8, .09), (2.9, .95, F + .85), col=WOOD)
    b.box((.12, .6, .82), (2.9, .95, F + .42), col=WOOD2)
    for x in (2.5, 3.2):
        b.lathe([(.02, 0), (.09, 0), (.17, .09), (.02, .06)], Matrix.Translation((x, .85, F + .9)), WHITE, 12)
    b.box((3.2, .3, .06), (-1.9, 1.25, F + 1.85), col=WOOD2)
    for i in range(8):
        b.cone(.1, .1, .24, (-3.3 + i * .4, 1.25, F + 2.0), col=[RED, CREAM, BLUE, YEL][i % 4], n=10)


wagon('kitchen', rgb('#d8b45a'), RED, rgb('#7a4632'), [(-3.15, -2.0, 2.3, 3.3), (2.0, 3.15, 2.3, 3.3)], kitchen)


def crane(b, g, gl, fr):
    b.cone(.9, .85, .3, (0, .9, F + .15), col=IRON, n=18)          # winch
    b.cone(.42, .42, 1.3, (0, .9, F + .85), (0, math.pi / 2, 0), WOOD, 16)
    for x in (-.7, .7):
        b.cone(.6, .6, .09, (x, .9, F + .85), (0, math.pi / 2, 0), YEL, 18)
    for i in range(9):
        b.cone(.445, .445, .04, (-.5 + i * .125, .9, F + .85), (0, math.pi / 2, 0), IRON, 14)
    b.tube((0, .9, F + 1.2), (0, .9, 4.2), .07, col=STEEL)
    for x, z in ((-3.6, 0), (-2.8, 0), (-3.2, 1), (2.7, 0), (3.5, 0)):
        crate(b, x, 1.0, F + .13 + z * .8, .6, (WOOD, YEL, ORANGE)[rnd.randrange(3)])
    b.box((1.0, .05, .5), (2.9, 1.36, F + 1.7), col=YEL)
    b.path([(-2, 1.3, F + 1.9), (-1.7, 1.25, F + 1.4), (-1.4, 1.25, F + 1.4), (-1.1, 1.3, F + 1.9)], .05, IRON, 6)


wagon('crane', rgb('#c9952f'), BLACK, rgb('#4c5358'), [(-3.2, -2.2, 2.5, 3.2), (2.2, 3.2, 2.5, 3.2)], crane)
if PART == 'wagons':
    b = MB()                                                       # the arm on the roof: reaches along +x, turns around its origin
    b.cone(.55, .5, .22, (0, 0, .1), col=IRON, n=16)
    b.box((.7, .6, .6), (-.1, 0, .5), col=YEL)
    b.box((.5, .5, .45), (-.65, 0, .45), col=IRON)
    for y in (-.16, .16):
        b.tube((.1, y, .6), (3.2, y * .5, 2.0), .05, col=YEL, n=6)
        b.tube((.1, y, 1.05), (3.2, y * .5, 2.05), .04, col=YEL, n=6)
    for i in range(7):
        t = (i + .5) / 7
        b.tube((.1 + 3.1 * t, -.14, .6 + 1.4 * t), (.1 + 3.1 * t + .15, .14, 1.05 + 1.0 * t), .025, col=BLACK, n=5)
    b.cone(.16, .16, .14, (3.25, 0, 2.02), (math.pi / 2, 0, 0), IRON, 12)
    add('cranearm', ao=.4, ground=None, solid=b)
    b = MB()                                                       # its claw, hangs from its origin
    b.ball(.17, (0, 0, 0), (1, 1, .8), IRON, 10)
    for k in range(3):
        a = k * 2.094
        b.path([(0, 0, -.05), (math.cos(a) * .3, math.sin(a) * .3, -.2), (math.cos(a) * .26, math.sin(a) * .26, -.5)], .05, YEL, 6)
    add('claw', ao=0, ground=None, solid=b)


def generator(b, g, gl, fr):
    COPPER = rgb('#d97a3a', .8)
    M = Matrix.Translation((-.2, .8, F + .85)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    b.lathe([(.02, -1.25), (.45, -1.25), (.5, -1.15), (.5, -.9), (.62, -.85), (.62, .85), (.5, .9), (.5, 1.15), (.45, 1.25), (.02, 1.25)], M, lambda p: COPPER if abs(p.x + .2) < .84 else BLUE, 22)
    for i in range(8):
        b.cone(.645, .645, .06, (-.95 + i * .215, .8, F + .85), (0, math.pi / 2, 0), COPPER if i % 2 else BLACK, 20)
    b.box((2.7, .95, .3), (-.2, .85, F + .15), col=IRON)
    b.cone(.16, .16, .7, (1.35, .8, F + .85), (0, math.pi / 2, 0), STEEL, 10)
    b.cone(.62, .62, .12, (1.7, .8, F + .85), (0, math.pi / 2, 0), RED, 20)
    for x in (-3.5, -2.7):                                        # coils with a glowing ball
        b.cone(.3, .24, .35, (x, .95, F + .17), col=IRON, n=14)
        b.tube((x, .95, F + .3), (x, .95, F + 1.5), .09, col=WHITE, n=10)
        for k in range(6):
            b.cone(.17, .17, .05, (x, .95, F + .5 + k * .17), col=COPPER, n=14)
        g.ball(.19, (x, .95, F + 1.65), col=rgb('#8fe8ff'), n=12)
    b.box((1.5, .25, 1.7), (3.2, 1.22, F + 1.1), col=IRON)         # switchboard
    for i in range(3):
        b.cone(.17, .17, .05, (2.75 + i * .45, 1.08, F + 1.6), (math.pi / 2, 0, 0), CREAM, 14)
        g.ball(.06, (2.75 + i * .45, 1.07, F + 1.2), col=[rgb('#7cff6a'), LAMP, HOT][i], n=8)
    b.tube((3.2, 1.05, F + .7), (3.2, .75, F + 1.0), .04, col=RED)
    b.path([(-2.7, .95, F + 1.9), (-1.6, 1.2, 3.55), (1.6, 1.2, 3.55), (2.9, 1.2, F + 1.95)], .04, BLACK, 6)
    for x in (-3.2, 3.2):                                         # lightning rods on the back edge of the roof
        b.tube((x, 1.2, 4.0), (x, 1.2, 4.9), .05, col=COPPER, n=8)
        g.ball(.12, (x, 1.2, 4.98), col=rgb('#8fe8ff'), n=10)


wagon('generator', rgb('#3f5f7c'), rgb('#d97a3a', .8), rgb('#39424e'), [(-3.15, -2.0, 2.3, 3.3)], generator)
done(PART)
