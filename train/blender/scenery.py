"""Scenery of the worlds, one file each: python scenery.py hills | canyon | north | city | ash"""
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
if WORLD == 'city':                             # grey houses, and green over everything
    WALL, WALL2, MOSS, MOSS2, HOLE, RUST = rgb('#8b8f8a'), rgb('#a39c88'), rgb('#3f7038'), rgb('#7fa84a'), rgb('#20242c'), rgb('#9a5530')
    TRUNK, PINK = grain('#5c4636', '#3c2e26', 3, (3, 3, .6)), rgb('#e88ab0')

    def ivy(b, x, y, z, n, w=.5):               # leaves that hang down a wall
        for k in range(n):
            q = w * (1 - k / (n + 1) * .6)
            b.box((q + rnd.uniform(-.1, .2), .16, .46), (x + rnd.uniform(-.14, .14), y - .06, z - .2 - k * .42), (0, rnd.uniform(-.3, .3), 0), mix(MOSS2, MOSS, k / n + rnd.uniform(-.2, .2)))

    def ruin(name, nx, nf, d, wall, seed, cw=2.7, ch=3.1):
        """A tall house with holes for windows and a broken top."""
        r = random.Random(seed)
        b = MB()
        tops = [max(2, nf - int(abs(k - r.randrange(nx)) * r.uniform(.3, 1.3)) - r.randrange(2)) for k in range(nx)]
        for k in range(nx):
            x = (k - (nx - 1) / 2) * cw
            for f in range(tops[k]):
                z = f * ch
                c = tint(mix(wall, MOSS, .35 * max(0, 1 - f / 2) + .1 * r.random()), .1)
                b.box((cw + .02, d, ch + .02), (x, 0, z + ch / 2 - .4), col=c)
                if f == 0 and k == nx // 2:
                    b.box((1.7, .14, 2.3), (x, -d / 2 - .02, .8), col=HOLE), b.box((2.6, 1.0, .16), (x, -d / 2 - .45, 2.15), (.1, 0, 0), RUST)
                else:
                    b.box((cw * .56, .14, ch * .52), (x, -d / 2 - .02, z + ch * .52 - .4), col=HOLE), b.box((cw * .68, .3, .14), (x, -d / 2 - .1, z + ch * .22 - .4), col=tint(WALL2))
                    if r.random() < .3:
                        b.box((.1, .16, ch * .5), (x, -d / 2 - .05, z + ch * .52 - .4), (0, r.uniform(-.5, .5), 0), WALL2)
            h = tops[k] * ch - .4
            for q in range(3):                  # the broken edge, with green on it
                b.box((cw / 3, d * r.uniform(.5, 1), r.uniform(.4, 1.6)), (x + (q - 1) * cw / 3, 0, h + .3), col=tint(wall))
            clump(b, (x + r.uniform(-.5, .5), -d * .32, h + .5), r.uniform(.8, 1.25), grain('#3f7038', '#86b04c', 2), seed + k, 1, .7)
            b.tube((x + .5, -d * .3, h), (x + .8, -d * .3, h + 1.9), .035, col=RUST, n=4)
            if r.random() < .75:
                ivy(b, x + r.uniform(-.9, .9), -d / 2, h, r.randrange(5, 14), r.uniform(.6, 1.2))
        for k in range(nx + 1):
            clump(b, ((k - nx / 2) * cw, -d / 2 - .5, .1), r.uniform(.7, 1.1), grain('#3f7038', '#86b04c', 2), seed + 20 + k, 1, .7)
        add(name, ao=1.6, ground=0, solid=b)
    ruin('ruin0', 4, 7, 7, WALL, 3), ruin('ruin1', 3, 9, 7, rgb('#7d8790'), 8), ruin('ruin2', 6, 4, 8, rgb('#a08a72'), 5), ruin('ruin3', 5, 6, 7, rgb('#8c7f7a'), 21)
    for i, (c0, c1, H) in enumerate((('#2f6038', '#7cae4c', 4.4), ('#3a6a30', '#a0b84a', 3.2))):
        t, l = MB(), MB()                       # trees with wide roots and lianas
        t.path([(0, 0, -.4), (.2, 0, H * .5), (-.1, .05, H)], lambda q: .46 - .2 * q, TRUNK, 9)
        for k in range(6):
            a = k * 1.05 + i
            t.path([(0, 0, 1.0), (.6 * math.cos(a), .6 * math.sin(a), .35), (1.25 * math.cos(a), 1.25 * math.sin(a), -.25)], lambda q: .2 - .1 * q, TRUNK, 6)
            t.path([(0, 0, H * .75), (1.0 * math.cos(a), 1.0 * math.sin(a), H + .3), (1.9 * math.cos(a), 1.9 * math.sin(a), H + .8)], lambda q: .16 - .1 * q, TRUNK, 6)
            clump(l, (1.9 * math.cos(a), 1.9 * math.sin(a), H + .9 + .4 * (k % 2)), 1.25, leaf(c0, c1, H, H + 3, .4), k + i * 9, 2, .7)
            l.tube((2.1 * math.cos(a), 2.1 * math.sin(a), H + .5), (2.15 * math.cos(a), 2.1 * math.sin(a), H - 1.2 - .5 * (k % 3)), .045, .03, (*rgb('#4a7a34')[:3], .5), 4)
        clump(l, (0, 0, H + 1.6), 1.7, leaf(c0, c1, H, H + 3, .4), i + 40, 2, .7)
        add(f'tree{i}', ao=1.4, strength=.85, ground=0, solid=t, plant=l)
    l = MB(keep=True)                           # fern
    for k in range(13):
        a = k * 2.4
        L_, h = rnd.uniform(.7, 1.05), rnd.uniform(.5, .85)
        for q in range(4):
            t0, t1 = q / 4, (q + 1) / 4
            p0, p1 = (V((math.cos(a) * L_ * t, math.sin(a) * L_ * t, h * math.sin(t * 2.4))) for t in (t0, t1))
            s = V((-math.sin(a), math.cos(a), 0)) * .17
            l.quad([tuple(p0 + s * (1 - t0) * (t0 * 2 + .3)), tuple(p0 - s * (1 - t0) * (t0 * 2 + .3)), tuple(p1 - s * (1 - t1) * 1.4), tuple(p1 + s * (1 - t1) * 1.4)], [(*mix(rgb('#2f6a34'), rgb('#8cc04e'), t)[:3], t * .7) for t in (t0, t0, t1, t1)])
    add('fern', ao=0, ground=None, plant=l)
    l = MB()
    for k in range(5):
        clump(l, (math.cos(k * 1.7) * .6, math.sin(k * 1.7) * .4, .35), .62, leaf('#33662e', '#86b44a', 0, 1.1, .4), k, 1)
    for k in range(6):
        l.ball(.08, (math.cos(k * 1.1) * .8, -.45 - .1 * (k % 2), .4 + .13 * (k % 4)), col=(*PINK[:3], .3), n=5)
    add('bush', ao=.8, ground=0, plant=l)
    grass('grass', ('#3f7030', '#9cc054'), 14, .6), grass('flowers', ('#4a7a34', '#8ab848'), 13, .55, .02, .5, ['#f2e25a', '#f4f0e8', '#e88ab0', '#b48ae0'])
    for i in range(2):                          # pieces of houses
        b = MB()
        for k in range(7 + i * 3):
            a, q, s = k * 2.4 + i, .2 + .16 * k, rnd.uniform(.35, .8) * (1 + i * .5)
            b.box((s * 1.4, s, s * .7), (q * math.cos(a), q * math.sin(a), .15 + rnd.uniform(0, .5) * (1 - k * .08)), (rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), a), tint(mix(WALL, MOSS, rnd.random() * .5)))
        for k in range(4):
            b.tube((rnd.uniform(-.7, .7), rnd.uniform(-.4, .4), .3), (rnd.uniform(-1, 1), rnd.uniform(-.6, .4), 1.3), .025, col=RUST, n=4)
        clump(b, (.3, .2, .6 + i * .2), .5, grain('#3f7038', '#86b04c', 2), 60 + i, 1, .6)
        add(f'rock{i}', ao=.7, ground=0, solid=b)

    def car(name, paint, L_=3.9, bus=False):
        b = MB()
        h, H = (.5, 2.5) if bus else (.45, .75)
        b.box((L_, 1.75, H), (0, 0, h + H / 2), col=tint(paint)), b.box((L_ + .12, 1.8, .16), (0, 0, h + .06), col=RUST)
        if bus:
            for k in range(5):
                b.box((.95, 1.8, .85), (-L_ / 2 + 1.0 + k * (L_ - 1.4) / 4.6, 0, 2.1), col=HOLE)
            b.box((L_ - .2, 1.82, .14), (0, 0, 1.45), col=CREAM)
        else:
            b.box((L_ * .52, 1.55, .62), (-.15, 0, 1.45), col=tint(paint)), b.box((L_ * .2, 1.6, .42), (-.62, 0, 1.45), col=HOLE), b.box((L_ * .2, 1.6, .42), (.36, 0, 1.45), col=HOLE), b.box((.14, 1.4, .2), (L_ / 2, 0, .95), col=CREAM)
        for x in (-L_ * .31, L_ * .31):
            for y in (-.82, .82):
                b.cone(.36, .36, .2, (x, y, .3), (math.pi / 2, 0, 0), HOLE, 10), b.cone(.15, .15, .24, (x, y, .3), (math.pi / 2, 0, 0), RUST, 7)
        top = h + H + (0 if bus else .6)
        for k in range(4 if bus else 2):
            clump(b, ((k - (1.5 if bus else .5)) * L_ * .24 - .15, .1, top), rnd.uniform(.5, .7), grain('#3f7038', '#86b04c', 2), 70 + k, 1, .45)
        ivy(b, -L_ * .3, -.9, top, 4 if bus else 2), ivy(b, L_ * .2, -.9, top - (0 if bus else .5), 3 if bus else 1)
        clump(b, (L_ * .45, -.7, .2), .5, grain('#3f7038', '#86b04c', 2), 77, 1, .7)
        add(name, ao=.8, ground=0, solid=b)
    car('car0', rgb('#a8483a')), car('car1', rgb('#5a8a94')), car('bus', rgb('#c89a3c'), 7.6, True)
    b = MB()                                    # a street lamp that has not shone for years
    b.path([(0, 0, -.3), (.1, 0, 3), (.25, 0, 4.9), (.9, 0, 5.5), (1.5, 0, 5.3)], lambda t: .1 - .03 * t, IRON, 7), b.box((.7, .3, .16), (1.7, 0, 5.22), (0, .2, 0), WALL2), b.lathe([(.26, -.2), (.24, .5), (.12, .7)], None, IRON, 9)
    ivy(b, .25, -.05, 4.7, 7, .4), clump(b, (.1, 0, .1), .55, grain('#3f7038', '#86b04c', 2), 81, 1, .7)
    add('streetlamp', ao=.4, ground=0, solid=b)
    b, g = MB(), MB()
    b.tube((0, 0, -.3), (.1, 0, 3.6), .09, .08, IRON, 7), b.box((.42, .34, 1.15), (.1, 0, 4.1), col=HOLE)
    for z, c in ((4.45, '#7a2a24'), (4.1, '#8a6a24'), (3.75, '#4fc06a')):
        (g if z < 4 else b).ball(.12, (.1, -.17, z), (1, .5, 1), rgb(c), 8)
    ivy(b, .0, -.1, 3.4, 5, .35)
    add('signal', ao=.4, ground=0, solid=b, glow=g)
    b = MB()                                    # someone who was important once
    b.box((1.7, 1.7, 1.5), (0, 0, .6), col=WALL2), b.box((2.0, 2.0, .2), (0, 0, 1.4), col=WALL)
    BR = rgb('#5a9080')
    b.lathe([(.42, 1.5), (.34, 2.3), (.4, 2.9), (.16, 3.15)], None, BR, 10), b.ball(.22, (0, 0, 3.35), col=BR, n=9), b.tube((.3, 0, 2.95), (.75, -.1, 3.7), .1, .08, BR, 6), b.tube((-.32, 0, 2.95), (-.45, -.1, 2.2), .1, .08, BR, 6)
    clump(b, (-.3, 0, 3.0), .3, grain('#3f7038', '#86b04c', 2), 90, 1), ivy(b, .4, -.85, 1.4, 3), clump(b, (.9, -.6, .1), .6, grain('#3f7038', '#86b04c', 2), 91, 1)
    add('statue', ao=.6, ground=0, solid=b)
    pole()
    b = MB()
    for x in (-1.5, 0, 1.5):
        b.box((.1, .1, 1.5), (x, 0, .6), col=IRON)
    for k in range(9):
        b.box((.05, .05, 1.2), (-1.4 + k * .35, 0, .65), (0, rnd.uniform(-.1, .1), 0), RUST)
    b.box((3.1, .06, .08), (0, 0, 1.2), col=IRON), b.box((3.1, .06, .08), (0, 0, .2), col=IRON), ivy(b, rnd.uniform(-1, 1), -.05, 1.35, 3)
    add('fence', ao=.3, ground=0, solid=b)
    b = MB()                                    # a tree has fallen across the track
    b.path([(-.5, -3.4, .5), (0, -1, .75), (.2, 1.4, .8), (0, 3.6, .6)], lambda t: .62 - .16 * t, grain('#6a5240', '#443428', 3, (3, .6, 3)), 11)
    for k in range(7):
        a = k * .9
        b.path([(-.5, -3.2, .5), (-.5 + .7 * math.cos(a), -3.7, .6 + .7 * math.sin(a)), (-.5 + 1.2 * math.cos(a), -4.0, .7 + 1.2 * math.sin(a))], lambda t: .15 - .11 * t, TRUNK, 5)
    for k in range(4):
        clump(b, (rnd.uniform(-.5, .5), -1.8 + k * 1.3, 1.25), .55, grain('#3f7038', '#86b04c', 2), 95 + k, 1, .55)
        b.path([(0, -1.5 + k, .8), (-.6 + .4 * k, -1.7 + k, 1.6), (-.7 + .5 * k, -1.8 + k, 2.2)], lambda t: .12 - .09 * t, TRUNK, 5)
    add('trunk', ao=.4, ground=0, solid=b)
    b, g = MB(), MB()                           # a shop with a torn awning
    house(b, g, 8, 6, 3.6, rgb('#9a9484'), rgb('#5f6a62'), .5, ((-2.6, 1.7), (2.6, 1.7)), 0)
    for k in range(9):
        if k != 6:
            b.box((.94, 1.7, .08), (-3.75 + k * .94, -3.8, 3.05 - .03 * (k % 2)), (.35, 0, 0), RED if k % 2 else CREAM)
    b.box((8.4, .3, .9), (0, -3.05, 4.1), col=rgb('#4c6a5c'))
    for k in range(4):
        clump(b, (-3 + k * 2, -1, 4.6), .9, grain('#3f7038', '#86b04c', 2), 110 + k, 1, .6)
    ivy(b, -3.7, -3.1, 4.2, 8, .8), ivy(b, 3.5, -3.1, 4.4, 6, .7)
    add('shop', ao=1.3, ground=0, solid=b, glow=g)
    b, g = MB(), MB()                           # the Glasshouse: warm light behind the panes
    FR = rgb('#dfe6da')
    b.box((13, 7, .9), (0, 0, .2), col=WALL2)
    for k in range(9):
        x = -6 + k * 1.5
        for y in (-3.3, 3.3):
            b.box((.16, .16, 3.4), (x, y, 2.3), col=FR)
        b.path([(x, -3.3, 4), (x, -2.4, 5.3), (x, 0, 6.2), (x, 2.4, 5.3), (x, 3.3, 4)], lambda t: .08, FR, 5)
        if k < 8:
            g.box((1.3, .06, 1.45), (x + .75, -3.28, 1.5), col=rgb('#e8c878')), g.box((1.3, .06, 1.45), (x + .75, -3.28, 3.15), col=rgb('#f4dc94')), g.box((1.3, 1.5, .06), (x + .75, -2.85, 4.72), (.95, 0, 0), rgb('#cfe0b0'))
            clump(b, (x + .75, -3.42, .95 + .35 * (k % 3)), .42, grain('#3f7038', '#86b04c', 2), 120 + k, 1, .9)
    for z in (.7, 2.32, 4):
        b.box((12.2, .18, .14), (0, -3.32, z), col=FR)
    b.box((1.7, .2, 2.7), (0, -3.42, 1.9), col=rgb('#4c6a5c')), b.box((.1, .24, .3), (.5, -3.46, 1.9), col=CREAM)
    add('glasshouse', ao=1.4, ground=0, solid=b, glow=g)
if WORLD == 'ash':                              # a burnt coast: black trees, black rock, and what the sea has left
    pole()
    COAL, COAL2, EMB, BONE, RUST, ROPE = rgb('#2c2733'), rgb('#423a48'), rgb('#ff8a2a'), rgb('#cfc4b4'), rgb('#8a4a34'), rgb('#b8976a')
    LAVA = rgb('#ffb030')
    for i in range(3):                          # burnt trees, embers are still in them
        b, g = MB(), MB()
        h = (6.4, 4.8, 7.6)[i]
        P = [(0, 0, -.3), (.12 * (i - 1), 0, h * .4), (.35 * (1 - i), .1, h * .75), (.2, 0, h)]
        b.path(P, lambda t: .34 * (1 - t) + .05, grain('#241f2a', '#4a4250', 3, (1, 1, .4), i), 9)
        for k in range(8):
            t = .3 + k * .085
            x, y, z = spline(P, t)
            a = k * 2.4 + i
            L = (1.9 - k * .16)
            q = (x + math.cos(a) * L, y + math.sin(a) * L * .7, z + L * .55)
            b.path([(x, y, z), ((x + q[0]) / 2, (y + q[1]) / 2, z + L * .16), q], lambda t: .1 * (1 - t) + .025, COAL, 5)
        for k in range(5):
            x, y, z = spline(P, .12 + k * .13)
            g.box((.12, .1, .3), (x + .1 * (-1) ** k, y - .3 * (1 - k * .14), z), (0, .3 * (-1) ** k, 0), EMB)
        add(f'burnt{i}', ao=.4, ground=0, solid=b, glow=g)
    rocks('rock', 3, '#2e2a38', '#5a5366', .8, 40)
    for i in range(2):                          # columns of black stone
        b = MB()
        for k in range(13 if i else 9):
            a, r = k * 2.4, .52 * math.sqrt(k) * 1.15
            h = (3.6 if i else 2.2) * (1 - r / 4) * rnd.uniform(.7, 1.15)
            b.cone(.62, .6, h + .5, (math.cos(a) * r, math.sin(a) * r * .8, h / 2 - .25), (0, 0, .2), tint(rgb('#3d3848'), .16), 6, smooth=False)
            b.cone(.6, .6, .06, (math.cos(a) * r, math.sin(a) * r * .8, h + .02), (0, 0, .2), tint(rgb('#5f586c'), .1), 6, smooth=False)
        add(f'basalt{i}', ao=.8, ground=0, solid=b)
    b, g = MB(), MB()                           # a crack in the ground with fire in it
    for k in range(12):
        a = k / 12 * 6.283
        b.ico(rnd.uniform(.34, .6), (math.cos(a) * 1.5, math.sin(a) * .85, .05), 1, tint(COAL, .2), False, rock_fn(k + 60))
    g.cone(1.35, 1.35, .1, (0, 0, .1), (0, 0, 0), LAVA, 9), b.box((1.4, .24, .16), (.1, -.1, .14), (0, 0, .5), COAL), b.box((.9, .2, .16), (-.4, .3, .14), (0, 0, -.7), COAL)
    add('vent', ao=0, ground=None, solid=b, glow=g)
    b = MB()                                    # the bones of a whale
    b.path([(-4.4, 0, .5), (-1.5, 0, 1.05), (1.8, 0, 1.0), (3.6, 0, .6)], lambda t: .2, BONE, 7)
    for k in range(8):
        x, r = -3.1 + k * .78, 1.35 + math.sin((k + 1) / 9 * 3.14) * 1.1
        for s in (-1, 1):
            b.path([(x, 0, .95), (x + .1, s * r * .8, r * .95), (x + .2, s * r * .95, r * .4 + .2), (x + .25, s * r * .7, -.1)], lambda t: .1 * (1 - t * .4), tint(BONE, .06), 6)
    b.ico(1, (4.5, 0, .7), 2, BONE, True, lambda p: V((p.x * 1.4, p.y * .75, p.z * .7))), b.ball(.2, (4.7, -.68, .8), col=COAL, n=8)
    b.path([(5.0, -.3, .3), (6.2, -.15, .2), (6.9, 0, .35)], lambda t: .16 * (1 - t) + .05, BONE, 6)
    add('whale', ao=.5, ground=0, solid=b)
    b, g = MB(), MB()                           # a ship that has run aground, on its side
    def hull(u, v):
        x = -7 + 14 * u
        w = 2.5 * math.sin(min(1, .25 + u * 1.6) * 1.57) * (1 - max(0, u - .55) ** 2 * 4.6)
        a = (v - .5) * 3.0
        return V((x, math.sin(a) * w, 2.6 - math.cos(a) * 2.6 + max(0, u - .6) * 2.2))
    b.sheet(hull, 16, 10, lambda u, v, p: tint(rgb('#6a2f30') if p.z < 1.2 else rgb('#39404f') if int(p.z * 2.2) % 3 else rgb('#8a4a34'), .12))
    b.box((11.5, 3.6, .2), (-.8, 0, 2.6), col=rgb('#54443c'))
    b.box((3.4, 2.6, 2.4), (-3.6, 0, 3.8), col=rgb('#8d8578')), b.box((3.8, 3.0, .24), (-3.6, 0, 5.05), col=RED), b.box((2.2, 2.0, 1.4), (-3.8, 0, 5.8), col=rgb('#b4ab98')), b.box((2.6, 2.4, .2), (-3.8, 0, 6.55), col=COAL2)
    for x in (-4.7, -3.6, -2.5):
        b.cone(.3, .3, .1, (x, -1.32, 3.9), (1.57, 0, 0), COAL, 10)
    b.cone(.62, .55, 2.4, (-.9, 0, 4.0), (0, .2, 0), RUST, 12), b.cone(.6, .6, .5, (-.72, 0, 4.9), (0, .2, 0), COAL, 12)
    b.tube((2.6, 0, 2.6), (3.4, 0, 8.2), .13, .08, WOOD2, 7), b.tube((1.9, -.9, 6.2), (4.3, .9, 6.8), .07, col=WOOD2, n=5)
    for k in range(4):
        b.tube((3.2, 0, 7.6), (.4 + k * 1.9, -1.5, 2.7), .02, col=ROPE, n=4)
    b.box((2.2, .1, 1.5), (1.2, -2.45, 1.2), (.3, .1, 0), COAL)
    add('ship', ao=1.6, ground=0, solid=b)
    b, g = MB(), MB()                           # a fisher's hut on short legs, half burnt
    house(b, g, 4.6, 3.6, 2.5, rgb('#5a4a48'), rgb('#3a343f'), 1.5, [(-1.3, 1.6)], .9)
    for x, z, a in ((1.9, 3.5, .5), (.8, 3.9, -.4), (-.4, 3.8, .2)):
        b.box((1.3, .3, .3), (x, -1.3, z), (.5, a, .2), COAL)
    for k in range(6):
        b.box((.05, .05, 1.2), (-3.6 + k * .26, -1.9, .8), (0, .1 * (-1) ** k, 0), ROPE)
    b.box((1.8, .1, .1), (-3, -1.9, 1.45), col=WOOD2), b.box((.1, .1, 1.7), (-3.85, -1.9, .7), col=WOOD2), b.box((.1, .1, 1.7), (-2.1, -1.9, .7), col=WOOD2)
    add('hut', ao=1.2, ground=0, solid=b, glow=g)
    b = MB()                                    # an anchor in the sand
    b.tube((0, 0, .1), (.5, 0, 2.5), .11, col=RUST, n=8), b.path([(-1.1, 0, .9), (-.5, 0, .1), (.4, 0, .05), (1.1, 0, .75)], lambda t: .13, RUST, 7), b.box((1.3, .14, .16), (.42, 0, 2.05), (0, -.2, 0), WOOD2)
    b.path([(.55 + .25 * math.cos(k / 8 * 6.283), 0, 2.78 + .25 * math.sin(k / 8 * 6.283)) for k in range(9)], lambda t: .05, RUST, 5)
    add('anchor', ao=.3, ground=0, solid=b)
    b = MB()                                    # wood from the sea
    b.path([(-1.8, 0, .2), (-.4, .1, .3), (1.0, 0, .22), (1.9, -.1, .5)], lambda t: .2 * (1 - t * .5), grain('#7a7078', '#a89c98', 3, (.4, 1, 1)), 8), b.path([(-.2, 0, .3), (.2, -.2, .9), (.1, -.2, 1.3)], lambda t: .09 * (1 - t * .6), rgb('#8f858a'), 6), b.path([(-1.5, .4, .1), (.6, .7, .15)], lambda t: .11, rgb('#6a6068'), 6)
    add('driftwood', ao=.3, ground=0, solid=b)
    b, g = MB(), MB()                           # a buoy
    b.cone(.85, .7, .8, (0, 0, .4), col=RED, n=12), b.cone(.45, .3, 1.7, (0, 0, 1.6), col=CREAM, n=8), b.box((1, .1, .1), (0, 0, 2.4), col=IRON), g.ball(.2, (0, 0, 2.65), col=EMB, n=8)
    add('buoy', ao=.2, ground=0, solid=b, glow=g)
    grass('grass', ['#8a7468', '#b09880', '#6a5a5c'], 12, .55, .03, .35)
    b = MB()
    for x in (0, 1.6):
        b.box((.16, .16, 1.2), (x, 0, .5), (0, .06 * (1 if x else -1), 0), COAL2)
    b.box((1.7, .08, .14), (.8, 0, .85), (0, .1, 0), COAL), b.box((1.1, .08, .14), (.5, 0, .45), (0, -.2, 0), COAL)
    add('fence', ao=.3, ground=0, solid=b)
    b, g = MB(), MB()                           # what lies on the rails: half cold lava
    for k in range(11):
        b.ico(rnd.uniform(.55, .95), (rnd.uniform(-.8, .8), -1.7 + k * .34, rnd.uniform(.4, 1.1)), 2, tint(COAL, .25), False, rock_fn(k + 90))
    for k in range(9):
        g.box((.16, .7, .12), (-.98 + (k % 3) * .06, -1.5 + k * .37, .5 + (k % 4) * .27), (.6 * (-1) ** k, 0, 0), LAVA)
        g.box((.7, .12, .1), (rnd.uniform(-.5, .5), -1.95, .35 + (k % 5) * .24), (0, .5 * (-1) ** k, 0), LAVA)
    add('slag', ao=.3, ground=0, solid=b, glow=g)
    # ---- the end of the line
    b, g = MB(), MB()
    b.cone(4.6, 3.6, 1.6, (0, 0, .5), col=rgb('#4a4454'), n=14, smooth=False)
    for k in range(7):                          # white, with red rings
        r0, r1 = 2.5 - k * .16, 2.34 - k * .16
        b.cone(r0, r1, 2.1, (0, 0, 2.3 + k * 2.1), col=rgb('#b83a3a') if k % 2 else rgb('#e6dccb'), n=16)
    b.box((1.7, .5, 2.6), (0, -2.35, 2.5), col=rgb('#4a4454')), b.box((1.2, .55, 2.2), (0, -2.42, 2.3), col=WOOD2)
    for z in (6.6, 10.8):
        b.box((.9, .3, 1.3), (0, -2.12 + (z - 4) * .075, z), col=COAL)
    b.cone(2.1, 2.1, .3, (0, 0, 17), col=IRON, n=16)
    for k in range(14):
        a = k / 14 * 6.283
        b.tube((math.cos(a) * 1.95, math.sin(a) * 1.95, 17.1), (math.cos(a) * 1.95, math.sin(a) * 1.95, 18), .04, col=IRON, n=4)
    b.path([(math.cos(k / 16 * 6.283) * 1.95, math.sin(k / 16 * 6.283) * 1.95, 18) for k in range(17)], lambda t: .05, IRON, 4)
    for k in range(8):
        a = k / 8 * 6.283
        b.tube((math.cos(a) * 1.15, math.sin(a) * 1.15, 17), (math.cos(a) * 1.15, math.sin(a) * 1.15, 19.2), .07, col=IRON, n=5)
    b.cone(1.6, .15, 1.5, (0, 0, 19.9), col=rgb('#b83a3a'), n=12), b.ball(.25, (0, 0, 20.8), col=IRON, n=8)
    add('lighthouse', ao=1.2, ground=0, solid=b)
    g = MB()
    g.cone(.95, .95, 2, (0, 0, 18.1), col=rgb('#fff0b0'), n=10)
    add('lamp', ao=0, ground=None, glow=g)
    b = MB()                                    # the bowl that carries the fire up
    b.box((1.5, .5, .5), (0, 0, .25), col=rgb('#4a4454')), b.box((.4, .36, .8), (0, 0, .8), col=IRON), b.cone(.35, .8, .5, (0, 0, 1.35), col=IRON, n=10), b.cone(.8, .84, .12, (0, 0, 1.62), col=rgb('#c98a3a'), n=10), b.cone(.6, .6, .06, (0, 0, 1.62), col=COAL, n=10)
    add('bowl', ao=.3, ground=0, solid=b)
    # ---- to use
    b = MB()                                    # a lifeboat, small and near
    b.sheet(lambda u, v: V((-1.25 + 2.5 * u, math.sin((v - .5) * 3) * .34 * math.sin(.2 + u * 2.7), .62 - math.cos((v - .5) * 3) * .6)), 10, 8, lambda u, v, p: CREAM if p.z > .42 else rgb('#c8552e'))
    b.box((2.1, .5, .06), (0, 0, .5), col=WOOD), b.box((.2, .5, .1), (-.4, 0, .62), col=WOOD2), b.box((.2, .5, .1), (.5, 0, .62), col=WOOD2), b.box((.6, .3, .34), (.05, 0, .72), (0, 0, .1), rgb('#35688f'))
    add('lifeboat', ao=.2, ground=0, solid=b)
    b, g = MB(), MB()                           # a stove that still burns
    b.box((.95, .5, .9), (0, 0, .55), col=COAL2), b.box((1.05, .56, .1), (0, 0, 1.03), col=IRON), b.box((.14, .14, 1), (.3, .05, 1.5), col=IRON), b.box((.2, .2, .2), (-.35, 0, .05), col=IRON), b.box((.2, .2, .2), (.35, 0, .05), col=IRON), b.cone(.2, .24, .3, (-.2, 0, 1.22), col=rgb('#35688f'), n=9)
    g.box((.5, .1, .4), (0, -.25, .55), col=EMB)
    for x in (-.14, .04, .2):
        b.box((.05, .1, .42), (x, -.28, .55), col=IRON)
    add('stove', ao=.2, ground=0, solid=b, glow=g)
    b, g = MB(), MB()                           # an ember as big as a head
    b.ico(.34, (0, 0, .2), 1, tint(COAL, .2), False, rock_fn(77))
    for k in range(9):
        a = k * 2.4
        g.ball(.12, (math.cos(a) * .27, math.sin(a) * .27, .06 + (k % 4) * .13), col=LAVA if k % 2 else EMB, n=6)
    add('ember', ao=0, ground=None, solid=b, glow=g)
    b = MB()                                    # a can of oil on a hook
    b.box((.62, .34, .74), (0, 0, -.1), col=RED), b.box((.64, .36, .2), (0, 0, -.1), col=rgb('#feae34')), b.box((.16, .16, .14), (.18, 0, .33), col=IRON), b.path([(-.2, 0, .27), (-.12, 0, .5), (.05, 0, .5), (.08, 0, .27)], lambda t: .035, IRON, 5), b.tube((0, 0, .45), (0, 0, .95), .025, col=IRON, n=4)
    add('oil', ao=0, ground=None, solid=b)
    # ---- the Dusk itself. The game moves the parts
    D0, D1, D2 = rgb('#141020'), rgb('#2b2140'), rgb('#4b3570')
    def cloud(b, c, r, seed, fl=(1, .5, 1)):
        o = V((seed * 2.1, seed, 5.3))
        b.ico(1, c, 3, lambda *q: mix(D0, D2, max(0, min(1, .32 + q[-1].z * .035 + .6 * noise.noise(q[-1] * .35 + o)))), False, lambda p: V((p.x * r * fl[0], p.y * r * fl[1], p.z * r * fl[2])) * (1 + .34 * noise.noise(p * 1.7 + o)))
    b = MB()
    for k, (x, z, r) in enumerate(((0, 1.5, 6), (-5.4, 2.4, 4.2), (5.4, 2.2, 4.2), (-9, .2, 3), (9.2, .4, 3), (-3.6, 5.4, 3.4), (3.8, 5.2, 3.4), (0, 6.4, 3.2), (-12, 2, 2.2), (12, 1.6, 2.2))):
        cloud(b, (x, 1.5 if abs(x) > 1 else 0, z), r, k + 3)
    for s in (-1, 1):                           # horns
        b.path([(s * 4.6, 0, 6.2), (s * 7.6, .3, 8.4), (s * 8.6, .4, 11.4)], lambda t: 1.1 * (1 - t) + .08, lambda *q: mix(D1, D2, .5), 8)
    b.box((6.6, 1.2, 1.3), (0, -3.3, -1.7), col=D0)                                     # the open mouth is only darker
    for k in range(7):
        b.cone(.42, .04, 1.1, (-2.7 + k * .9, -4.0, -1.5), (math.pi, 0, 0), rgb('#8b7ab8'), 5, smooth=False)
    add('duskface', ao=0, ground=None, solid=b)
    b = MB()
    cloud(b, (0, -.6, -1.6), 3.7, 40, (1.15, .7, .5))
    for k in range(6):
        b.cone(.38, .04, .95, (-2.2 + k * .9, -3.4, .15), (0, 0, 0), rgb('#8b7ab8'), 5, smooth=False)
    add('duskjaw', ao=0, ground=None, solid=b)
    g = MB()
    for s in (-1, 1):                           # slanted eyes
        P = [(s * 1.0, -7, 1.5), (s * 2.3, -7, .7), (s * 4.6, -7, 1.7), (s * 6.2, -7, 4.2), (s * 3.4, -7, 3.0)]
        P = P if s < 0 else P[::-1]
        g.quad(P, rgb('#b03a8a'), False), g.quad([(x, y + .15, z) for x, y, z in P[::-1]], rgb('#b03a8a'), False)
    add('duskeyes', ao=0, ground=None, glow=g)
    b, g = MB(), MB()                           # a hand that holds on to a roof. The arm goes away into the dark
    b.path([(0, .9, .9), (-.3, 2.6, 3.0), (-1.2, 6, 5.6), (-2.6, 11, 7)], lambda t: .62 + .9 * t, lambda *q: mix(rgb('#7a4488'), D1, max(0, min(1, (q[-1].z - 1.6) * .3 + noise.noise(q[-1])))), 10)
    b.ico(1, (0, .2, .85), 2, grain('#6a3a7a', '#8a5098', 2), False, lambda p: V((p.x * 1.05, p.y * .8, p.z * .62)))
    for k in range(4):
        x = -1.05 + k * .7
        b.path([(x * .8, 0, 1.0), (x * 1.25, -.5, 1.55), (x * 1.5, -.95, .9), (x * 1.55, -1.05, .1)], lambda t: .27 * (1 - t * .5), rgb('#7f4a90'), 7), b.cone(.15, .02, .6, (x * 1.56, -1.08, -.1), (math.pi, 0, 0), rgb('#b8a4e8'), 6)
    b.path([(-.9, .1, .8), (-1.7, -.2, .9), (-2.0, -.6, .2)], lambda t: .27 * (1 - t * .5), rgb('#7f4a90'), 7)
    for x in (-.4, .3):
        g.box((.5, .06, .1), (x, -.62, 1.02), (0, .3, 0), rgb('#b03a8a'))
    add('duskhand', ao=.2, ground=None, solid=b, glow=g)
done(WORLD)
