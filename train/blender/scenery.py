"""Scenery of the worlds, one file each: python scenery.py hills | canyon | north"""
from lib import *

WORLD = sys.argv[1]
reset(9)
rnd = random.Random(4)
WOOD, WOOD2, STONE, CREAM, RED = rgb('#a5744a'), rgb('#5f4028'), rgb('#8d8a80'), rgb('#ecdcb4'), rgb('#a8392b')
IRON, LAMP = rgb('#3c4147', .6), rgb('#ffcf80')


def tint(c, k=.12):
    f = 1 + (rnd.random() - .5) * 2 * k
    return tuple(v * f for v in c[:3]) + (c[3],)


def leaf(c0, c1, z0, z1, bend=1.0):
    """Leaves get lighter towards the top and bend more there."""
    a, b_ = rgb(c0), rgb(c1)
    return lambda *q: mix(a, b_, (q[-1].z - z0) / (z1 - z0) + .35 * noise.noise(q[-1] * 1.6))[:3] + (bend * max(0, min(1, q[-1].z / z1)),)


def clump(b, c, r, col, seed, sub=2, flat=.85):
    o = V((seed * 3.1, seed, seed * 7.7))
    b.ico(1, c, sub, col, False, lambda p: V((p.x * r, p.y * r, p.z * r * flat)) * (1 + .3 * noise.noise(p * 2.1 + o)))


def house(b, g, w, d, h, wall, roof, hr=1.6, wins=(), door=None, over=.4):
    n = max(3, int(w / .45))
    for i in range(n):
        b.box((w / n - .025, d, h + .5), (-w / 2 + (i + .5) * w / n, 0, h / 2 - .25), col=tint(wall))
    L = math.hypot(d / 2 + over, hr)
    for s in (-1, 1):
        for i in range(5):
            t = (i + .5) / 5
            for k in range(max(2, int(w / 1.2))):
                m = max(2, int(w / 1.2))
                b.box(((w + .8) / m - .02, L / 5 + .06, .1), (-(w + .8) / 2 + (k + .5) * (w + .8) / m, s * (d / 2 + over) * (1 - t), h + hr * t), (-s * math.atan2(hr, d / 2 + over), 0, 0), tint(roof, .18))
    for x in (-w / 2, w / 2):
        b.quad([(x, -d / 2, h), (x, d / 2, h), (x, 0, h + hr * .95)], wall, False), b.quad([(x, 0, h + hr * .95), (x, d / 2, h), (x, -d / 2, h)], wall, False)
    for x, z in wins:
        b.box((1.0, .12, 1.1), (x, -d / 2 - .03, z), col=CREAM), g.box((.8, .14, .9), (x, -d / 2 - .035, z), col=LAMP)
        b.box((.05, .18, .9), (x, -d / 2 - .03, z), col=CREAM), b.box((.8, .18, .05), (x, -d / 2 - .03, z), col=CREAM)
    if door is not None:
        b.box((1.2, .12, 2.2), (door, -d / 2 - .03, 1.1), col=CREAM), b.box((.95, .16, 2.0), (door, -d / 2 - .04, 1.0), col=WOOD2)


def rocks(name, n, c0, c1, flat=.8, seed=0, layers=0):
    for i in range(n):
        b = MB()
        fn = rock_fn(i * 3 + seed, 1.3)
        base = grain(c0, c1, 1.4, (1, 1, 1 + layers), i)
        b.ico(1, (0, 0, .3), 3, base, False, lambda p: V((fn(p).x, fn(p).y * .85, fn(p).z * flat)))
        add(f'{name}{i}', ao=.8, ground=0, solid=b)


def pole():
    b = MB()
    b.tube((0, 0, -.3), (0, 0, 6.4), .11, .085, WOOD2, 8)
    for z in (5.4, 6.0):
        b.box((.12, 1.9, .13), (0, 0, z), col=WOOD)
        for y in (-.8, -.4, .4, .8):
            b.cone(.055, .035, .16, (0, y, z + .14), col=rgb('#5aa0a8', .3), n=7)
    add('pole', ao=.3, ground=0, solid=b)


def grass(name, cols, n=14, h=.5, w=.03, r=.35, flower=None):
    b = MB(keep=True)
    for i in range(n):
        a, q = rnd.random() * 6.28, rnd.random() ** .5 * r
        x, y, k, l = q * math.cos(a), q * math.sin(a), h * rnd.uniform(.6, 1.1), rnd.random() * 6.28
        dx, dy, bx, by = math.cos(l) * w, math.sin(l) * w, math.cos(l + 1.5) * k * .35, math.sin(l + 1.5) * k * .35
        c, c2 = rgb(cols[0], 0), rgb(cols[1], 1)
        b.quad([(x - dx, y - dy, -.05), (x + dx, y + dy, -.05), (x + bx, y + by, k)], [c, c, c2])
        if flower and i % 4 == 0:
            b.ico(.06, (x + bx, y + by, k), 0, rgb(rnd.choice(flower), 1), False)
    add(name, ao=0, ground=None, plant=b)


if WORLD == 'hills':
    for i, (c0, c1) in enumerate((('#3f7030', '#8db84a'), ('#4a7a2c', '#a8c452'), ('#b0702a', '#e8a83a'))):
        t, l = MB(), MB()
        h = 2.4 + i * .3
        t.path([(0, 0, -.4), (.05, 0, h * .5), (-.08, .05, h), (0, 0, h + 1.3)], lambda q: .32 - .2 * q, grain('#6a4a30', '#4c3422', 3, (3, 3, .6)), 9)
        for k in range(5):
            a = k * 1.3 + i
            t.path([(0, 0, h * .8), (.7 * math.cos(a), .7 * math.sin(a), h + .5), (1.4 * math.cos(a), 1.4 * math.sin(a), h + 1.1)], lambda q: .13 - .09 * q, WOOD2, 6)
            clump(l, (1.25 * math.cos(a), 1.25 * math.sin(a), h + 1.2 + .3 * (k % 2)), 1.15 + .15 * (k % 3), leaf(c0, c1, h, h + 3.6, .5), k + i * 9)
        clump(l, (0, 0, h + 2.4), 1.5, leaf(c0, c1, h, h + 3.6, .5), i + 40)
        add(f'tree{i}', ao=1.4, strength=.85, ground=0, solid=t, plant=l)
    for i in range(2):
        t, l = MB(), MB()
        t.tube((0, 0, -.4), (0, 0, 2), .2, .16, WOOD2, 8)
        for k in range(5):
            z, r = 1.1 + k * 1.15, 1.75 - k * .32
            l.lathe([(.05, z - .05), (r, z - .1), (r * .55, z + .75), (.06, z + 1.65)], Matrix.Rotation(k, 4, 'Z'), lambda p: mix(rgb('#23503a'), rgb('#5a9450'), (p.z - 1) / 6)[:3] + (p.z / 12,), 9, False)
        add(f'pine{i}', ao=1.3, ground=0, solid=t, plant=l)
    l = MB()
    for k in range(4):
        clump(l, (math.cos(k * 1.7) * .5, math.sin(k * 1.7) * .4, .35), .6, leaf('#42702c', '#93b84a', 0, 1.1, .4), k, 1)
    add('bush', ao=.8, ground=0, plant=l)
    grass('grass', ('#4f7a2c', '#a8c654')), grass('flowers', ('#5a8a34', '#8ab848'), 13, .55, .02, .5, ['#f2e25a', '#f4f0e8', '#e8604a', '#b48ae0'])
    grass('wheat', ('#a8842c', '#f0cf62'), 34, 1.0, .03, .8)
    rocks('rock', 2, '#9a958a', '#6f6b62')
    pole()
    b, g = MB(), MB()
    house(b, g, 7, 5, 3.2, rgb('#e6d6b0'), rgb('#9a4632'), 2.2, ((-2, 1.8), (2, 1.8)), 0)
    b.box((.8, .8, 2.4), (2, .8, 5), col=rgb('#9a5a44'))
    add('farm', ao=1.4, ground=0, solid=b, glow=g)
    b, g = MB(), MB()
    house(b, g, 9, 6.5, 4, RED, rgb('#5a5450'), 3)
    b.box((3, .14, 3), (0, -3.3, 1.5), col=CREAM), b.box((2.7, .18, 2.7), (0, -3.3, 1.5), col=rgb('#7a2a20'))
    for s in (-1, 1):
        b.box((.2, .22, 3.7), (0, -3.32, 1.5), (0, s * .78, 0), CREAM)
    add('barn', ao=1.4, ground=0, solid=b)
    b, g = MB(), MB()
    b.lathe([(2.2, -.3), (2.1, 0), (1.5, 6.5), (1.6, 6.6)], None, grain('#efe4c8', '#d8c8a0', 2), 12, False)
    b.lathe([(1.75, 6.5), (1.7, 6.9), (1.0, 8.0), (.05, 8.5)], None, rgb('#8a4030'), 12, False)
    b.box((1.0, .3, 2), (0, -2.1, 1), (-.09, 0, 0), WOOD2), g.box((.7, .3, .8), (0, -1.75, 4), (-.09, 0, 0), LAMP)
    b.tube((0, -1.2, 6.9), (0, -2.3, 6.9), .13, col=WOOD2)
    add('mill', ao=1.2, ground=0, solid=b, glow=g)
    b = MB()
    for k in range(4):
        M = Matrix.Rotation(k * math.pi / 2, 4, 'Y')
        b.box((.12, .12, 4.4), (0, 0, 2.2), col=WOOD2, M=M)
        for q in range(9):
            b.box((1.0, .04, .3), (.5, 0, .9 + q * .4), col=CREAM, M=M)
    add('sails', ao=0, ground=None, solid=b)
    b = MB()
    for x in (-1.5, 0, 1.5):
        b.box((.14, .14, 1.3), (x, 0, .5), col=tint(WOOD))
    for z in (.5, .95):
        b.box((3.1, .06, .16), (0, -.08, z), (0, rnd.uniform(-.02, .02), 0), tint(WOOD))
    add('fence', ao=.3, ground=0, solid=b)
    b = MB()
    b.lathe([(1.0, 0), (1.15, .3), (1.0, 1.1), (.55, 1.7), (.03, 2.0)], None, grain('#e0bc58', '#b8902e', 6, (1, 1, 3)), 14)
    add('hay', ao=.5, ground=0, solid=b)
    b = MB()
    clump(b, (0, 0, .72), .5, grain('#f4efe2', '#dcd4c2', 4), 3, 2, .8)
    b.ball(.17, (.56, 0, .85), (1.3, .85, 1), rgb('#2e2a28'), 9)
    for x in (-.25, .25):
        for y in (-.17, .17):
            b.tube((x, y, .45), (x, y, 0), .05, col=rgb('#2e2a28'), n=6)
    add('sheep', ao=.4, ground=0, solid=b)

if WORLD == 'canyon':
    def strata(k, seed):
        cs = [rgb(c) for c in ('#b5532f', '#d9804a', '#c4633a', '#e8a468', '#a8472a', '#cf7440')]

        def fn(*q):
            p = q[-1]
            z = p.z / k + .5 * noise.noise(V((p.x * .12, p.y * .12, seed)))
            i = math.floor(z)
            c = mix(cs[(i * 7 + seed) % 6], cs[(i * 7 + 7 + seed) % 6], max(0, (z - i - .8) * 5))
            f = 1 + .22 * noise.noise(p * .7)
            return tuple(v * f for v in c[:3]) + (0,)
        return fn
    for i, (r, h) in enumerate(((9, 17), (6, 22), (13, 12))):
        b = MB()

        def mesa(u, v, r=r, h=h, i=i):
            a = u * 2 * math.pi
            z = v * h * 1.12
            top = z > h
            q = r * (1.5 - .62 * min(1, z / h * 1.6) ** .5) * (1 + .22 * noise.noise(V((math.cos(a) * 1.8, math.sin(a) * 1.8, i * 5 + z * .05))) + .07 * noise.noise(V((math.cos(a) * 5, math.sin(a) * 5, z * .5))) + .05 * math.sin(z * 1.9))
            if top:
                q *= max(0, 1 - (z - h) / (h * .12))
                z = h + .5 * noise.noise(V((math.cos(a) * q, math.sin(a) * q, 3)))
            return V((q * math.cos(a), q * math.sin(a), z - 1))
        b.sheet(mesa, 34, 22, strata(1.5, i))
        b.weld = True
        for f in b.bm.faces:
            f.smooth = False
        add(f'mesa{i}', ao=4, strength=.6, ground=0, solid=b)
    b = MB()
    b.path([(-7, 0, -1), (-6, 0, 6), (-2.5, 0, 9.6), (2.5, 0, 9.8), (6, 0, 6), (6.6, 0, -1)], lambda t: 2.3 - 1.1 * math.sin(t * math.pi) + .2 * math.sin(t * 23), strata(1.3, 2), 12)
    add('arch', ao=3, ground=0, solid=b)
    rocks('rock', 3, '#c86a3e', '#94442a', .8, 5, 1.5)
    CAC, CAC2 = rgb('#4f7f4a'), rgb('#7fa85a')

    def ribbed(b, pts, r, n=12):
        b.path(pts, r, lambda t, p: mix(CAC, CAC2, .5 + .8 * noise.noise(p * 6)), n)
    for i in range(2):
        b, f = MB(), MB()
        H = 3.4 - i
        ribbed(b, [(0, 0, -.2), (0, 0, H * .5), (.03, 0, H), (.03, 0, H + .22)], lambda t: .27 if t < .9 else .27 - (t - .9) * 2.2)
        for s, z in ((-1, 1.2), (1, 1.7 - i * .6)):
            ribbed(b, [(0, 0, z), (s * .55, 0, z + .05), (s * .78, 0, z + .4), (s * .8, 0, z + 1.2), (s * .8, 0, z + 1.32)], lambda t: .17 if t < .9 else .17 - (t - .9) * 1.4, 9)
        for k in range(4):
            b.ball(.07, (.03 + .1 * math.cos(k * 1.6), .1 * math.sin(k * 1.6), H + .22), col=rgb('#f07a9a'), n=6)
        add(f'cactus{i}', ao=.5, ground=0, solid=b)
    b = MB()
    for k in range(7):
        b.lathe([(.03, 0), (.12, .1), (.13, .4), (.02, .55)], Matrix.Translation((.28 * math.cos(k * .9), .25 * math.sin(k * .9), -.05)) @ Matrix.Rotation(.4, 4, (math.sin(k), math.cos(k), 0)), mix(CAC, CAC2, k / 7), 8)
    add('smallcactus', ao=.3, ground=0, solid=b)
    b = MB()
    b.path([(0, 0, -.3), (.1, 0, 1.2), (-.1, .1, 2.2), (.2, 0, 3.2)], lambda t: .2 - .13 * t, grain('#8a7460', '#5c4a3c', 4), 8)
    for k in range(6):
        a = k * 2.1
        z = 1.3 + k * .3
        b.path([(0, 0, z), (.6 * math.cos(a), .6 * math.sin(a), z + .5), (1.2 * math.cos(a + .3), 1.2 * math.sin(a + .3), z + .7), (1.5 * math.cos(a), 1.5 * math.sin(a), z + 1.2)], lambda t: .08 - .065 * t, grain('#8a7460', '#5c4a3c', 4), 6)
    add('deadtree', ao=.4, ground=0, solid=b)
    grass('grass', ('#9a7a3c', '#d8b868'), 16, .55, .025, .3), grass('flowers', ('#8a7a3c', '#c8b060'), 12, .4, .02, .4, ['#f0a03a', '#e85a4a'])
    b = MB()
    for k in range(22):
        a, c = rnd.random() * 6.28, V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()
        q = c.to_track_quat('Z', 'Y').to_matrix()
        b.path([q @ V((.45 * math.cos(a + t), .45 * math.sin(a + t), 0)) for t in (0, .7, 1.4, 2.1, 2.8)], .014, tint(rgb('#a8854a'), .3), 4)
    add('tumbleweed', ao=0, ground=None, solid=b)
    b = MB()
    B = rgb('#efe6d0')
    b.ball(.6, (0, 0, .55), (1.1, .85, .9), B, 14), b.path([(.4, 0, .5), (.9, 0, .3), (1.25, 0, .15)], lambda t: .34 - .14 * t, B, 9)
    for s in (-1, 1):
        b.ball(.15, (.42, s * .42, .62), (1, .5, 1), rgb('#2a1c14'), 8)
        b.path([(-.1, s * .4, .9), (-.2, s * 1.0, 1.1), (.0, s * 1.4, 1.6), (.2, s * 1.45, 1.95)], lambda t: .13 - .11 * t, B, 7)
    add('skull', ao=.4, ground=0, solid=b)
    pole()
    b, g = MB(), MB()
    house(b, g, 8, 6, 3.4, rgb('#b08a5c'), rgb('#6a4a34'), 1.2, ((-2.6, 1.7), (2.6, 1.7)), 0)
    for i in range(18):
        b.box((.46, .16, 3.4), (-3.95 + i * .465, -3.1, 5.0), col=tint(rgb('#c49a62')))
    b.box((5, .1, 1.1), (0, -3.24, 5.4), col=CREAM), b.box((5.2, .06, 1.3), (0, -3.2, 5.4), col=RED), b.box((8.6, 2.2, .12), (0, -4, 3.3), (.08, 0, 0), WOOD2)
    for x in (-4, -1.4, 1.4, 4):
        b.box((.16, .16, 3.3), (x, -4.9, 1.6), col=WOOD)
    b.box((8.6, 2.3, .16), (0, -4.0, .1), col=WOOD), b.box((8.5, .3, .2), (0, -3.1, 6.75), col=CREAM)
    add('saloon', ao=1.4, ground=0, solid=b, glow=g)
    b = MB()
    for s in (-1, 1):
        for y in (-1.6, 1.6):
            b.tube((s * 2.4, y * 1.2, -.3), (s * .5, y * .4, 9), .17, .13, WOOD2, 7)
    for z in (2, 4.5, 7):
        k = 1 - z / 11
        for s in (-1, 1):
            b.box((5.0 * k, .12, .16), (0, s * 1.9 * k, z), (0, s * .1, 0), WOOD), b.box((.12, 3.6 * k, .16), (s * 2.3 * k, 0, z), col=WOOD)
    b.cone(1.0, 1.0, .16, (0, 0, 9.1), (math.pi / 2, 0, 0), IRON, 18), b.box((1.6, 1.6, .12), (0, 0, 8.7), col=WOOD)
    for i in range(10):
        b.box((.4, 3, 2.6), (3.6 + i * .42, 0, 1.2), col=tint(WOOD))
    b.box((4.8, 3.8, .1), (5.5, 0, 2.8), (.12, 0, 0), rgb('#7a5648', .3))
    add('mine', ao=1.4, ground=0, solid=b)
if WORLD == 'north':                            # the game puts snow on everything that looks up, so the models stay dark
    SNOW, ICE, ICE2, LOG, LOG2 = rgb('#eef4fb'), rgb('#8fd0ee'), rgb('#d8f4ff'), rgb('#7a563c'), rgb('#4e3626')
    for i, (H, R, n) in enumerate(((7.4, 2.1, 6), (9.6, 2.3, 8), (4.2, 1.5, 4))):
        t, l = MB(), MB()
        t.tube((0, 0, -.5), (0, 0, 2), .24, .18, LOG2, 8)
        step = (H - 1.4) / n
        for k in range(n):
            z, r = 1.0 + k * step, R * (1 - k / (n + .6))

            def ragged(u, v, z=z, r=r, k=k, i=i):
                a = u * 2 * math.pi + k
                q = r * (1 - v) ** .8 * (1 + .16 * math.cos(a * 7 + k) * (1 - v)) + .04
                return V((q * math.cos(a), q * math.sin(a), z - .25 * (1 - v) + (step * 1.75) * v - .12 * math.cos(a * 7 + k) * (1 - v)))
            l.sheet(ragged, 14, 3, lambda u, v, p, H=H: (mix(rgb('#1c4450'), rgb('#3f7a78'), v * .6) if v < .4 else mix(rgb('#7fa8c4'), SNOW, (v - .2) * 1.6))[:3] + (max(0, p.z) / H * .35,))
        add(f'pine{i}', ao=1.2, ground=0, solid=t, plant=l)
    b = MB()
    for k in range(4):
        clump(b, (math.cos(k * 1.7) * .55, math.sin(k * 1.7) * .4, .15), .62, grain('#cfe0f0', '#f4f8ff', 3), k, 2, .7)
    for k in range(9):
        a = k * .7
        b.tube((.3 * math.cos(a), .3 * math.sin(a), .3), (.8 * math.cos(a), .7 * math.sin(a), .95 + .2 * (k % 2)), .022, .008, LOG2, 4)
    add('bush', ao=.6, ground=0, solid=b)
    b = MB()
    BARK = grain('#5e5a62', '#3c3a44', 4)
    b.path([(0, 0, -.4), (.1, 0, 1.4), (-.15, .1, 2.8), (.2, 0, 4.4)], lambda t: .24 - .17 * t, BARK, 8)
    for k in range(8):
        a, z = k * 2.1, 1.5 + k * .33
        b.path([(0, 0, z), (.7 * math.cos(a), .7 * math.sin(a), z + .5), (1.3 * math.cos(a + .3), 1.3 * math.sin(a + .3), z + .8), (1.7 * math.cos(a), 1.7 * math.sin(a), z + 1.4)], lambda t: .09 - .075 * t, BARK, 6)
    add('deadtree', ao=.4, ground=0, solid=b)
    rocks('rock', 2, '#7c8798', '#565f72', .8, 3)
    for i in range(2):                          # blocks of ice
        b = MB()
        for k in range(6 + i * 3):
            a, q = k * 2.4 + i, .25 + .16 * k
            h = rnd.uniform(1.0, 2.6) * (1 - k * .06) * (1 + i * .5)
            M = Matrix.Translation((q * math.cos(a), q * math.sin(a), -.2)) @ Matrix.Rotation(rnd.uniform(-.35, .35), 4, 'Y') @ Matrix.Rotation(rnd.uniform(-.35, .35), 4, 'X')
            b.lathe([(.3, 0), (.34, h * .6), (.02, h)], M, lambda p, h=h: mix(rgb('#4a9cc8'), ICE2, p.z / h), 5, False)
        add(f'ice{i}', ao=.7, ground=0, solid=b)
    grass('grass', ('#8a8468', '#d8cfae'), 9, .5, .022, .3)
    b, g = MB(), MB()                           # a log cabin
    for z in range(9):
        for y in (-2.4, 2.4):
            b.tube((-3.5, y, .15 + z * .34), (3.5, y, .15 + z * .34), .18, col=tint(LOG, .2), n=8)
        for x in (-3.1, 3.1):
            b.tube((x, -2.8, .3 + z * .34), (x, 2.8, .3 + z * .34), .18, col=tint(LOG, .2), n=8)
    for s in (-1, 1):
        for k in range(7):
            b.box((1.12, 3.7, .14), (-3.45 + k * 1.15, s * 1.5, 4.0), (-s * .62, 0, 0), tint(LOG2, .2))
    for x in (-3.1, 3.1):
        b.quad([(x, -2.4, 3.1), (x, 2.4, 3.1), (x, 0, 4.85)], LOG, False), b.quad([(x, 0, 4.85), (x, 2.4, 3.1), (x, -2.4, 3.1)], LOG, False)
    b.box((1.1, .14, 2.1), (0, -2.62, 1.05), col=LOG2)
    for x in (-2, 2):
        b.box((1.1, .16, 1.0), (x, -2.6, 1.7), col=CREAM), g.box((.86, .2, .78), (x, -2.61, 1.7), col=LAMP), b.box((.07, .24, .8), (x, -2.62, 1.7), col=CREAM), b.box((.86, .24, .07), (x, -2.62, 1.7), col=CREAM)
    b.box((.9, .9, 3.2), (2.2, .8, 4.6), col=STONE), b.box((1.1, 1.1, .2), (2.2, .8, 6.2), col=STONE)
    add('cabin', ao=1.3, ground=0, solid=b, glow=g)
    b = MB()                                    # a pile of logs
    for r in range(3):
        for k in range(5 - r):
            y = (k - (4 - r) / 2) * .5
            b.tube((-1.4, y, .25 + r * .42), (1.4, y, .25 + r * .42), .24, col=tint(LOG, .25), n=9)
            for x in (-1.41, 1.41):
                b.cone(.19, .19, .03, (x, y, .25 + r * .42), (0, math.pi / 2, 0), rgb('#d8b078'), 9)
    add('logs', ao=.5, ground=0, solid=b)
    b = MB()                                    # a reindeer
    FUR, FUR2 = rgb('#8a6a50'), rgb('#e4dccc')
    b.path([(-.75, 0, 1.12), (-.3, 0, 1.15), (.35, 0, 1.18), (.7, 0, 1.25)], lambda t: .3 + .06 * math.sin(t * 6), FUR, 10)
    b.path([(.55, 0, 1.25), (.9, 0, 1.6), (1.02, 0, 1.85)], lambda t: .22 - .08 * t, FUR2, 9), b.path([(.98, 0, 1.88), (1.25, 0, 1.8), (1.45, 0, 1.7)], lambda t: .13 - .05 * t, FUR, 8)
    for x in (-.6, .55):
        for y in (-.16, .16):
            b.tube((x, y, 1.05), (x, y, 0), .085, .05, FUR, 7)
    for s in (-1, 1):
        b.path([(1.0, s * .07, 2.0), (.85, s * .35, 2.35), (1.0, s * .5, 2.85)], lambda t: .035 - .015 * t, rgb('#d8c8a8'), 5)
        for q in (2.3, 2.6):
            b.tube((.9, s * .36, q), (1.2, s * .45, q + .28), .022, .01, rgb('#d8c8a8'), 5)
    b.ball(.12, (-.98, 0, 1.2), col=FUR2, n=7)
    add('deer', ao=.4, ground=0, solid=b)
    b = MB()
    for r, z in ((.55, .4), (.4, 1.15), (.28, 1.7)):
        b.ball(r, (0, 0, z), (1, 1, .95), grain('#e2ecf8', '#ffffff', 3), 14)
    b.cone(.05, .005, .3, (0, -.38, 1.7), (math.pi / 2, 0, 0), rgb('#f07a24'), 7)
    for s in (-1, 1):
        b.ball(.04, (s * .1, -.25, 1.79), col=rgb('#181a20'), n=6), b.tube((s * .35, 0, 1.25), (s * .95, -.1, 1.55), .03, .015, LOG2, 5)
    b.lathe([(.36, 1.92), (.36, 1.95), (.22, 1.95), (.2, 2.3), (.01, 2.31)], None, rgb('#22242c'), 14), b.lathe([(.27, 1.42), (.33, 1.46), (.27, 1.54)], None, RED, 14)
    add('snowman', ao=.4, ground=0, solid=b)
    b = MB()
    for x in (-1.5, 0, 1.5):
        b.box((.14, .14, 1.3), (x, 0, .5), col=tint(LOG))
    for z in (.5, .95):
        b.box((3.1, .06, .16), (0, -.08, z), (0, rnd.uniform(-.02, .02), 0), tint(LOG))
    add('fence', ao=.3, ground=0, solid=b)
    pole()
    b = MB()                                    # a snowdrift across the track

    b.ico(1, (0, 0, -.35), 4, lambda p: mix(rgb('#d4e6f8'), rgb('#ffffff'), p.z / 1.0), True, lambda p: V((p.x * 3.6, p.y * 2.5, max(-.1, p.z) * 1.9)) * (1 + .16 * noise.noise(p * 2.3 + V((4, 1, 2)))))
    for k in range(4):
        clump(b, (rnd.uniform(-2.6, 2.6), rnd.uniform(-1.8, 1.8), .6), rnd.uniform(.35, .6), grain('#e6f0fb', '#ffffff', 3), k + 60, 2, .9)
    for x, y, r in ((-.9, -.9, .5), (1.1, .4, -.4)):
        b.tube((x, y, .3), (x + r, y - .3, 2.3), .09, .03, LOG2, 6)
    add('drift', ao=.15, ground=-.3, solid=b)
    b, g = MB(), MB()                           # a fire in an iron basket, to get warm
    for k in range(10):
        a = k * .628
        b.tube((.26 * math.cos(a), .26 * math.sin(a), .5), (.36 * math.cos(a), .36 * math.sin(a), 1.02), .02, col=IRON, n=5)
    for z, r in ((.52, .27), (.76, .32), (1.0, .37)):
        b.lathe([(r - .02, z), (r + .025, z), (r + .025, z + .05), (r - .02, z + .05), (r - .02, z)], None, IRON, 14, False)
    for k in range(3):
        a = k * 2.09
        b.tube((.2 * math.cos(a), .2 * math.sin(a), .55), (.36 * math.cos(a), .36 * math.sin(a), 0), .03, col=IRON, n=5)
    for k in range(5):
        b.tube((.2 * math.cos(k), .2 * math.sin(k), .6), (-.2 * math.cos(k), -.2 * math.sin(k), .95), .055, col=LOG2, n=6)
    g.ball(.2, (0, 0, .82), (1, 1, .8), rgb('#ff8a2a'), 9)
    add('brazier', ao=.2, ground=0, solid=b, glow=g)
done(WORLD)
