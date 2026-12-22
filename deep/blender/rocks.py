"""Rocks, spires, vents, crystals and old bones."""
from lib import *

reset(21)
n_out = 0
GREY, GREEN, BROWN = rgb('#5c6462'), rgb('#3c5248'), rgb('#6b5f4e')


def add(name, ao=1.2, **parts):
    global n_out
    objs = [b.obj(f'{name}_{m}', m) for m, b in parts.items()]
    finish(objs, ao=ao, strength=.75, ground=-.2, rays=20)
    group(name, objs, (n_out * 6, 0, 0))
    for o in objs:
        o.location = (0, 0, 0)
    n_out += 1


def rcol(p):
    t = .5 + noise.noise(p * 1.3) * 1.2
    return mix(mix(GREY, BROWN, t), GREEN, max(0, p.z * .6 + noise.noise(p * 3)))


for i in range(4):
    b = MB()
    f = rock_fn(i + 1)
    b.ico(1, sub=4 if i < 2 else 3, col=rcol, fn=lambda p: V((f(p).x, f(p).y, f(p).z * (.75 if i % 2 else 1.05))))
    add(f'rock{i}', rock=b)

for i, (h, r) in enumerate(((9, 1.9), (14, 2.4))):      # spires
    b = MB()
    o = V((i * 9, 3, 1))

    def fn(p):
        z = (p.z * .5 + .5)
        w = r * (1.15 - .85 * z ** .8) * (1 + .5 * noise.noise(V((p.x, p.y, z * 4)) + o) + .22 * noise.noise(V((p.x * 3, p.y * 3, z * 11)) + o))
        q = V((p.x, p.y, 0))
        q = q.normalized() * min(1, q.length * 1.25) if q.length > 1e-4 else q
        return V((q.x * w + .8 * z * z, q.y * w, z * h - .8))
    b.ico(1, sub=4, col=lambda p: mix(rgb('#4e5558'), rgb('#7a6a58'), .5 + noise.noise(V((p.x * .4, p.y * .4, p.z * 1.6)))), fn=fn)
    add(f'spire{i}', 2, rock=b)

b = MB()                                                # arch
f = rock_fn(9, .8)
pts = [V((-5, 0, -1)), V((-4.9, 0, 2.5)), V((-3.6, .2, 5.4)), V((-1, .3, 6.9)), V((1.8, .2, 6.6)), V((4, 0, 4.7)), V((5, -.1, 2)), V((5.1, 0, -1))]
b.path(pts, lambda t: 1.35 + .5 * abs(t - .5) * 2, GREY, 18, close=True)
bmesh.ops.subdivide_edges(b.bm, edges=b.bm.edges[:], cuts=1, use_grid_fill=True)
for v in b.bm.verts:
    v.co += (v.co - V((0, 0, 2))).normalized() * (.9 * noise.noise(v.co * .55) + .35 * noise.noise(v.co * 1.6))
b.paint(b.bm.verts[:], rcol, True)
add('arch', 2.5, rock=b)

b, g = MB(), MB()                                       # black smoker
for k, (x, y, h, r) in enumerate(((0, 0, 4.2, .8), (1.2, .5, 2.8, .55), (-.8, .9, 2.1, .5), (.3, -1.1, 1.6, .45))):
    prof = [(r * 1.9, -.4)] + [(r * (1.35 - .75 * t + .18 * math.sin(t * 17 + k)), h * t) for t in [i / 10 for i in range(11)]] + [(r * .38, h + .02), (r * .3, h - .35)]
    b.lathe(prof, Matrix.Translation((x, y, 0)), lambda p: mix(rgb('#2a2624'), rgb('#a8742c'), .35 + noise.noise(p * 2) + .12 * p.z), 14)
    g.cone(r * .31, r * .31, .05, (x, y, h - .3), col=rgb('#ff6a1c'), n=12)
b.ico(1.9, (0, .2, -.7), 3, rgb('#3a322c'), fn=rock_fn(4))
add('vent', 1.5, rock=b, glow=g)


def crystals(name, c1, c2, n, seed, big=1.0):
    g, r = MB(), random.Random(seed)
    b = MB()
    b.ico(.6 * big, (0, 0, -.15), 2, rgb('#3a3a44'), fn=rock_fn(seed))
    for i in range(n):
        a, t = i * 2.4 + r.random(), r.uniform(.1, .75) if i else 0
        d = V((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t)))
        L, w = big * r.uniform(.7, 1.7) * (1 if i else 1.4), big * r.uniform(.1, .22)
        q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        col = lambda p: mix(c1, c2, p.length / (1.8 * big))
        g.cone(w * .8, w, L, d * L * .5, col=col, n=6, M=None, smooth=False) if False else None
        g.lathe([(w * .75, 0), (w, L * .75), (.01, L)], q, col, 6, smooth=False)
    add(name, .6, rock=b, crystal=g)


crystals('crystalBlue', rgb('#1a3aa8'), rgb('#7ae8ff'), 11, 3, 1.6)
crystals('crystalViolet', rgb('#4a1a9a'), rgb('#e07aff'), 11, 6, 2.2)

BONE, BONE2 = rgb('#d8d2b8'), rgb('#8a8468')
b = MB()                                                # ribs of something huge
for k in range(9):
    y, s = k * 1.9 - 7.6, 1 - abs(k - 3.5) * .09
    b.ico(.75, (0, y, .3), 2, BONE2, fn=lambda p: V((p.x, p.y * .8, p.z * .8)) * (1 + .3 * noise.noise(p * 2 + V((k, 0, 0)))))
    b.tube((0, y, .6), (0, y - .3, 1.7), .22, .1, BONE)
    for sd in (-1, 1):
        if (k, sd) in ((2, 1), (6, -1)):
            continue
        b.path([V((sd * (.3 + 4.2 * s * math.sin(t * 2.5)), y + .5 * t, .3 + 6.3 * s * (1 - math.cos(t * 2.2)) * .62)) for t in [i / 11 for i in range(12)]],
               lambda t: .3 - .22 * t, lambda t, p: mix(BONE2, BONE, .3 + t), 7)
add('ribs', 1.5, bone=b)
b = MB()                                                # its skull


def skull(p):
    q = V((p.x * 1.9, p.y * 4.2, p.z * 1.7))
    if p.y > 0:
        q.x *= 1 - .62 * p.y
        q.z *= 1 - .6 * p.y
    for sx in (-1, 1):
        d = (p - V((sx * .75, .1, .45))).length
        if d < .42:
            q *= .62 + .9 * d
    if p.z < -.1:
        q.z *= .45
    return q * (1 + .06 * noise.noise(p * 5)) + V((0, 0, .6))


b.ico(1, sub=4, col=lambda p: mix(BONE2, BONE, .5 + noise.noise(p * 1.2)), fn=skull)
for sd in (-1, 1):
    b.path([(sd * 1.6, -2.4, -.1), (sd * 1.7, 0, -.4), (sd * 1.0, 2.6, -.3), (sd * .4, 4.3, 0)], lambda t: .32 - .16 * t, BONE, 7)
    for i in range(9):
        t = i / 9
        b.cone(.1, .01, .5, (sd * (1.35 - 1.0 * t), .8 + 3.3 * t, .1), (0, 0, 0), BONE, 6)
add('skull', 1.5, bone=b)
done('rocks')
