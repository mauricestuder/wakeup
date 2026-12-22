"""The shipwreck on the twilight slope. Bow towards +Y, keel around z = 0. One big model."""
from lib import *

reset(7)
RUST, RUST2, OLD = rgb('#5d4a3e'), rgb('#a5552c'), rgb('#3c4a4a')
WOOD, WOOD2, DARK = rgb('#6b5d48'), rgb('#4a4234'), rgb('#101416')
N, M = 54, 14


def hp(u, v, s):      # u 0 bow .. 1 stern, v 0 keel .. 1 rail
    w = 4.2 * min(1, (u * 2.1) ** .62) * (v ** .42) * (1 + .12 * v)
    return V((s * w, 12 - u * 24 + (1 - u) ** 4 * 3 * v, v * 6.2 + (1 - u) ** 3 * 2 * v))


def hullcol(p):
    n = noise.noise(p * .5) + .5 * noise.noise(p * 1.7)
    base = OLD if p.z > 3.6 else RUST
    return mix(base, RUST2, .5 + n * 1.3)


b = MB()
for s in (-1, 1):
    vs = [[b.bm.verts.new(hp(i / N, j / M, s)) for j in range(M + 1)] for i in range(N + 1)]
    for i in range(N):
        for j in range(M):
            u, v = i / N, j / M
            h = noise.noise(V((u * 7, v * 3, s * 5)))
            if u > .82 + .2 * h or (h > .4 and u > .25):
                continue
            f = b.bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
            f.smooth = True
            for lp in f.loops:
                lp[b.c] = hullcol(lp.vert.co)
hull = b.obj('hull', 'rust', solid=.16)

b = MB()
for i in range(3, N, 3):
    for s in (-1, 1):
        b.path([hp(i / N, j / 7, s) * .97 for j in range(8)], .1, lambda t, p: hullcol(p * 2), 6)
for s in (-1, 1):
    b.path([hp(i / N, 1, s) + V((0, 0, 1)) for i in range(0, 38, 2)], .05, RUST2, 6)
    b.path([hp(i / N, 1, s) + V((0, 0, .5)) for i in range(0, 38, 2)], .03, RUST2, 5)
    b.path([hp(i / N, .98, s) for i in range(0, 44, 2)], .12, RUST, 6)
    for i in range(0, 38, 2):
        p = hp(i / N, 1, s)
        b.tube(p, p + V((0, 0, 1)), .045, col=RUST2, n=6)
b.path([(0, 5, 3), (.6, 4.6, 8), (1.8, 4, 16)], lambda t: .26 - .12 * t, RUST, 10)
b.tube((-2.4, 4.6, 12.1), (4.4, 4.0, 12.7), .1, col=RUST)
b.tube((-1.3, 4.6, 9), (3.2, 4.4, 9.4), .08, col=RUST)
b.tube((1.75, 4.1, 15.6), (0, 14, 8.3), .03, col=DARK, n=5)
b.tube((1.75, 4.1, 15.6), (3.6, -4, 6.4), .03, col=DARK, n=5)
b.tube((1.75, 4.1, 15.6), (-3.6, 2, 6.4), .03, col=DARK, n=5)
b.path([(0, 13.5, 7.4), (0, 16, 8.3), (0, 18.6, 9.4)], lambda t: .2 - .1 * t, RUST, 8)
for k in range(9):                                       # torn plates round the break
    a = k * .7
    b.box((1.2, .1, 1.6), (4 * math.cos(a), -8.5 + math.sin(k * 5), 3 + 2.6 * math.sin(a)), (.5 * math.sin(k), a, k), RUST2)
frame = b.obj('frame', 'rust')

b = MB()
for i in range(38):
    if random.random() < .2:
        continue
    y = 10.5 - i * .5
    w = 4.35 * min(1, ((12 - y) / 24 * 2.1) ** .62)
    b.box((w * 2, .42, .1), (0, y, 5.95 + random.uniform(-.06, .06)), (random.uniform(-.03, .03), random.uniform(-.02, .02), 0), mix(WOOD, WOOD2, random.random()))
for i in range(8):                                       # planks on the sea floor
    b.box((.45, random.uniform(2, 4), .1), (random.uniform(-7, 7), random.uniform(-15, -9), random.uniform(.1, .6)),
          (random.uniform(-.2, .2), random.uniform(-.2, .2), random.random() * 6), mix(WOOD, WOOD2, random.random()))
deck = b.obj('deck', 'wood')

b = MB()                                                 # wheelhouse and funnel
b.box((4.4, 4, 2.6), (0, -1, 7.3), col=rgb('#8a9088'))
b.box((5.0, 4.6, .2), (0, -1, 8.7), col=rgb('#6d5a48'))
b.box((3.2, 2.6, 1.5), (0, -1.2, 9.5), col=rgb('#8a9088'))
b.box((3.6, 3.0, .15), (0, -1.2, 10.3), col=rgb('#6d5a48'))
b.lathe([(.8, 0), (.75, 3), (.85, 3.05), (.85, 3.3), (.6, 3.3), (.6, .2)], Matrix.Translation((.2, -4.6, 6.2)) @ Euler((.25, .1, 0)).to_matrix().to_4x4(), rgb('#9a3a24'), 20)
b.box((1.6, 1.2, .9), (-2, 7.5, 6.4), col=RUST2)
b.box((1.8, 1.4, .12), (-2, 7.5, 6.9), col=RUST)
house = b.obj('house', 'rust', .05)
b = MB()
for x in (-1.4, 0, 1.4):
    b.box((.85, .1, .8), (x, 1.02, 7.6), col=DARK)
for y in (-2, -.6):
    for s in (-1, 1):
        b.box((.1, .8, .8), (s * 2.22, y, 7.6), col=DARK)
for x in (-.9, 0, .9):
    b.box((.6, .1, .6), (x, .12, 9.6), col=DARK)
b.box((.9, .1, 1.9), (.1, -3.02, 7.0), col=DARK)
win = b.obj('windows', 'metal')
b = MB()                                                 # anchor
b.tube((0, 0, 0), (0, 0, 2.4), .12, col=RUST)
b.tube((-.6, 0, 2.1), (.6, 0, 2.1), .08, col=RUST)
b.path([(-1.1, 0, .9), (-.8, 0, .3), (0, 0, 0), (.8, 0, .3), (1.1, 0, .9)], .13, RUST2, 8)
b.lathe([(.2, -.05), (.3, -.05), (.3, .05), (.2, .05), (.2, -.05)], Matrix.Translation((0, 0, 2.65)) @ R_Y, RUST2, 12)
anchor = b.obj('anchor', 'rust')
anchor.matrix_world = Matrix.Translation((7.5, 9, .7)) @ Euler((1.2, .3, .5)).to_matrix().to_4x4()

objs = [hull, frame, deck, house, win, anchor]
finish(objs, ao=3, strength=.8, rays=24)
group('wreck', objs)
done('wreck')
