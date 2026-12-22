"""The lighthouse (door towards -Y, hollow ground floor) and everything that stands in its room."""
from lib import *

reset(5)
N, STEP = 72, 2 * math.pi / 72
WOOD, DARKW = grain('#7a5a3c', '#4e3826', 2, (1, 1, 6)), grain('#4a3626', '#2e2118', 2)
IRON, BRASS = grain('#3a3f42', '#6a4a34', 3), rgb('#b88a3a')


def wall_r(z):
    return 5.6 - 2.5 * (max(z, 0) / 23) ** .8


def stripes(p):
    n = noise.noise(p * .8) * .5 + noise.noise(p * 3) * .25
    red = 6 + n * .1 < p.z < 11.2 or 16 < p.z < 20.4
    c = rgb('#9c3428') if red else rgb('#d9d3c2')
    c = mix(c, rgb('#6d6a5e'), max(0, n * 1.1 + .12))
    return mix(c, rgb('#4c5140'), max(0, .8 - p.z * .5 + n))


r0, r, w, m, g, gl, rf = MB(keep=True), MB(), MB(), MB(), MB(), MB(), MB()
a_of = lambda i: -math.pi / 2 + (i - .5) * STEP
DOOR = (0, 1, N - 1)


def ring(b, rf_, zs, col, inside=False):
    vs = [[V((rf_(z) * math.cos(a_of(i)), rf_(z) * math.sin(a_of(i)), z)) for i in range(N)] for z in zs]
    for k in range(len(zs) - 1):
        for i in range(N):
            if i in DOOR and zs[k + 1] <= 2.36:
                continue
            q = [vs[k][i], vs[k][(i + 1) % N], vs[k + 1][(i + 1) % N], vs[k + 1][i]]
            q = q[::-1] if inside else q
            b.quad(q, [col(p) for p in q])


ring(r0, wall_r, [-1.5, 0, .8, 1.6, 2.35] + [2.35 + .9 * i for i in range(1, 24)], stripes)
plaster = grain('#b9ae95', '#8b8069', 1.3)
ring(r0, lambda z: 4.9, [0, .8, 1.6, 2.35, 3.5], lambda p: mix(plaster(p), rgb('#4d4a3c'), max(0, .7 - p.z)), True)
for s, i in ((0, N - 1), (1, 2)):                                   # door frame
    a = a_of(i)
    d = V((math.cos(a), math.sin(a), 0))
    q = [d * 4.9, d * 5.6, d * wall_r(2.35) + V((0, 0, 2.35)), d * 4.9 + V((0, 0, 2.35))]
    r0.quad(q, rgb('#8b8069'))
    r0.quad(q[::-1], rgb('#8b8069'))
    w.tube(d * 5.62, d * 5.45 + V((0, 0, 2.4)), .09, col=DARKW, n=6)
A, B = a_of(N - 1), a_of(2)
da, db = V((math.cos(A), math.sin(A), 0)), V((math.cos(B), math.sin(B), 0))
Z = V((0, 0, 2.35))
q = [da * 4.9 + Z, db * 4.9 + Z, db * wall_r(2.35) + Z, da * wall_r(2.35) + Z]
r0.quad(q, rgb('#6b6250'))
r0.quad(q[::-1], rgb('#6b6250'))
w.tube(da * 5.45 + Z, db * 5.45 + Z, .1, col=DARKW, n=6)
r.box((1.9, 1.5, .24), (0, -5.75, -.08), col=rgb('#7c786c'))
for i in range(19):                                                 # floor boards and ceiling
    x = -4.8 + i * .53
    L = math.sqrt(max(.1, 24.6 - x * x)) * 2
    w.box((.5, L, .1), (x, 0, -.03), col=grain('#6d5038', '#4a3525', 1.5, (1, .4, 1), i))
    w.box((.52, L, .06), (x, 0, 3.5), col=grain('#4c3a2a', '#33261b', 1.5, (1, .4, 1), i))
w.cone(5.05, 5.05, .06, (0, 0, 3.56), col=DARKW, n=36)
for y in (-2.4, 0, 2.4):
    w.box((math.sqrt(24.3 - y * y) * 2, .22, .24), (0, y, 3.36), col=DARKW)
for a, z in ((.5, 8.5), (2.4, 13.5), (4.4, 18), (3.6, 9)):          # windows
    d, t = V((math.cos(a), math.sin(a), 0)), (0, 0, a - math.pi / 2)
    w.box((.95, .3, 1.35), d * (wall_r(z) - .02) + V((0, 0, z)), t, DARKW)
    m.box((.68, .34, 1.05), d * (wall_r(z) - .01) + V((0, 0, z)), t, rgb('#161d22'))
r.lathe([(2.9, 22.4), (4.1, 23), (4.1, 23.25), (.1, 23.26)], col=rgb('#5a564c'), n=36)
for i in range(18):
    a = i * math.pi / 9
    d = V((math.cos(a), math.sin(a), 0))
    m.tube(d * 3.9 + V((0, 0, 23.2)), d * 3.9 + V((0, 0, 24.3)), .035, col=IRON, n=5)
    if i % 2:
        m.tube(d * 1.85 + V((0, 0, 23.2)), d * 1.85 + V((0, 0, 26)), .05, col=IRON, n=5)
for z in (23.75, 24.3):
    m.path([V((3.9 * math.cos(i * math.pi / 18), 3.9 * math.sin(i * math.pi / 18), z)) for i in range(37)], .035, IRON, 5)
gl.lathe([(1.8, 23.2), (1.8, 26)], n=18, col=rgb('#cfe6e6'))
rf.lathe([(2.2, 25.95), (2.15, 26.1), (1.5, 26.9), (.7, 27.5), (.16, 27.8), (.14, 28.6), (.02, 28.9)], col=grain('#8a2f25', '#5c2a22', 2), n=24)
add('lighthouse', ao=2.2, ground=None, rock=r0, rock2=r, wood=w, metal=m, glass=gl, paint=rf)
g.ball(.6, (0, 0, 24.6), (1, 1, 1.4), rgb('#ffe2a0'), 14)
add('beacon', 0, glow=g)

# ---- furniture. Backs stand towards +Y (the wall)
w, m, c, g = MB(), MB(), MB(), MB()                                  # bed
w.box((2.1, .95, .12), (0, 0, .35), col=WOOD)
for x in (-1, 1):
    w.box((.1, 1, .95 if x < 0 else .7), (x * 1.05, 0, .45 if x < 0 else .33), col=DARKW)
c.sheet(lambda u, v: (-1 + 2 * u, -.5 + v, .47 + .12 * math.sin(math.pi * v) ** .5 * min(1, 6 * u, 6 * (1 - u)) + .02 * noise.noise(V((u * 9, v * 5, 0)))), 14, 8, rgb('#b8b1a0'))
c.sheet(lambda u, v: (-.35 + 1.4 * u, -.56 + 1.1 * v, .5 + .15 * math.sin(math.pi * v) ** .4 + .04 * noise.noise(V((u * 5, v * 4, 3)))), 14, 10,
        lambda u, v, p: rgb('#7c3a30') if int(u * 7) % 3 else rgb('#a8925e'))
c.ball(.3, (-.75, 0, .65), (.75, 1.1, .35), rgb('#d8d0bc'), 14)
add('bed', .5, wood=w, cloth=c)

w, m, g, p = MB(), MB(), MB(), MB()                                  # workbench
w.box((2.3, .85, .1), (0, 0, .95), col=WOOD)
for x in (-1, 1):
    for y in (-.32, .32):
        w.box((.12, .12, .92), (x, y, .46), col=DARKW)
w.box((2.1, .7, .05), (0, 0, .3), col=DARKW)
w.box((2.3, .06, .9), (0, .42, 1.75), col=DARKW)
m.box((.2, .3, .16), (-.85, -.2, 1.08), col=IRON)
m.box((.06, .3, .2), (-.85, -.42, 1.12), col=IRON)
for i, x in enumerate((-.8, -.5, -.2, .15)):
    m.box((.04, .02, .34), (x, .37, 1.85), (0, .1 * i, 0), rgb('#8a8f90'))
    w.box((.06, .04, .22), (x, .37, 1.62), (0, .1 * i, 0), rgb('#8a4a2a'))
p.lathe([(.001, 1), (.13, 1), (.13, 1.3), (.05, 1.38), (.05, 1.45)], Matrix.Translation((.45, .1, 0)), rgb('#7c2f26'), 12)
p.lathe([(.001, 1), (.1, 1), (.1, 1.2), (.001, 1.2)], Matrix.Translation((.8, .15, 0)), rgb('#46616a'), 12)
m.path([(.95, .3, 1), (.95, .3, 1.4), (.8, .05, 1.5)], .02, BRASS, 6)
g.ball(.06, (.78, 0, 1.45), col=rgb('#ffcf80'), n=8)
w.box((.5, .32, .02), (-.1, -.12, 1.01), (0, 0, .2), rgb('#c9bc98'))
add('bench', .7, bevel=.008, wood=w, metal=m, glow=g, paint=p)

for on in (0, 1):                                                    # workshop corner, broken and repaired
    w, m, g = MB(), MB(), MB()
    if on:
        w.box((1.7, .7, .1), (0, 0, .85), col=WOOD)
        for x in (-.7, .7):
            w.box((.14, .6, .85), (x, 0, .42), col=DARKW)
        m.cone(.34, .34, .1, (-.35, -.05, 1.3), (math.pi / 2, 0, 0), rgb('#8d8a80'), 20)
        m.tube((-.35, -.3, 1.3), (-.35, .25, 1.3), .03, col=IRON)
        m.box((.1, .1, .4), (-.35, .2, 1.08), col=IRON)
        m.box((.4, .3, .28), (.4, 0, 1.04), col=IRON)
        w.box((1.7, .06, 1.1), (0, .36, 1.75), col=DARKW)
        for i in range(6):
            m.box((.05, .02, .28 + .06 * (i % 3)), (-.7 + i * .28, .31, 1.95), (0, .06 * (i - 2), 0), rgb('#99a0a0'))
            w.box((.07, .04, .16), (-.7 + i * .28, .31, 1.68), col=rgb('#8a4a2a'))
        m.cone(.2, .06, .16, (0, -.1, 2.7), col=IRON)
        m.tube((0, -.1, 2.7), (0, -.1, 3.3), .012, col=IRON, n=4)
        g.ball(.075, (0, -.1, 2.6), col=rgb('#ffcf80'), n=8)
    else:
        w.box((1.7, .6, .08), (.1, -.1, .3), (.1, .32, .1), WOOD)
        for i in range(7):
            w.box((.12, 1.3 - i * .1, .05), (-.6 + i * .22, -.05, .1 + .06 * (i % 3)), (.15 * (i % 2), .1, i * .7), DARKW)
        m.cone(.34, .34, .08, (.5, -.3, .3), (1.1, .3, 0), IRON, 16)
        g = None
    add(f'work{on}', .7, bevel=.006, **({'glow': g} if g else {}), wood=w, metal=m)

    w, m, g, c = MB(), MB(), MB(), MB()                              # radio corner
    w.box((1.5, .7, .08), (0, 0, .78), col=WOOD)
    for x in (-.65, .65):
        w.box((.1, .6, .78), (x, 0, .39), col=DARKW)
    w.box((.95, .42, .6), (-.1, .08, 1.13), (0, 0, 0) if on else (0, .12, .2), DARKW if on else grain('#3c3027', '#221b16'))
    m.box((.85, .03, .5), (-.1, -.14, 1.13) if on else (-.06, -.3, .88), (0, 0, 0) if on else (1.2, 0, .2), grain('#50564c', '#3a3f38'))
    if on:
        for i in range(3):
            m.cone(.05, .05, .05, (-.35 + i * .16, -.17, .98), (math.pi / 2, 0, 0), BRASS, 10)
        g.box((.34, .02, .13), (-.24, -.16, 1.25), col=rgb('#ffbe62'))
        g.ball(.02, (.22, -.17, 1.3), col=rgb('#ff4a30'), n=6)
        m.cone(.11, .11, .02, (.14, -.16, 1.08), (math.pi / 2, 0, 0), rgb('#1c1d1c'), 14)
        m.path([(.55, -.1, .83), (.55, -.1, 1.05), (.5, -.16, 1.16)], .018, BRASS, 6)
        m.ball(.06, (.48, -.2, 1.2), (.8, .8, 1.1), IRON, 10)
        m.path([(-.5, .25, 1.4), (-.6, .33, 2.4), (-.4, .33, 3.4)], .012, IRON, 4)
    else:
        m.path([(-.2, -.3, .85), (.1, -.42, .84), (.3, -.36, .6), (.35, -.4, .2)], .012, rgb('#7c3a22'), 4)
        g = None
    w.box((.45, .42, .06), (.1, -.75, .48), col=WOOD)
    for x in (-.08, .28):
        for y in (-.92, -.58):
            w.box((.05, .05, .47), (x, y, .23), col=DARKW)
    w.box((.45, .05, .5), (.1, -.96, .76), col=WOOD)
    add(f'radio{on}', .6, bevel=.008, **({'glow': g} if g else {}), wood=w, metal=m)

w, c, m = MB(), MB(), MB()                                           # table with chair, plate, oil lamp
w.lathe([(.001, .72), (.6, .72), (.62, .76), (.6, .8), (.001, .8)], None, WOOD, 20)
w.tube((0, 0, 0), (0, 0, .74), .09, .07, DARKW, 8)
w.box((.7, .1, .06), (0, 0, .04), col=DARKW)
w.box((.1, .7, .06), (0, 0, .04), col=DARKW)
m.lathe([(.001, .81), (.13, .81), (.16, .84)], Matrix.Translation((.28, .2, 0)), rgb('#b8b8ae'), 16)
m.lathe([(.001, .8), (.05, .8), (.05, .92)], Matrix.Translation((-.32, .22, 0)), rgb('#4f6a74'), 12)
c.box((.3, .22, .006), (0, -.2, .806), (0, 0, .25), rgb('#d9cda8'))
add('table', .6, wood=w, metal=m, cloth=c)

w, m = MB(), MB()                                                    # chest
w.box((1.15, .62, .5), (0, 0, .27), col=WOOD)
w.path([(-.575, 0, .52), (.575, 0, .52)], .31, WOOD, 16, .75)
for x in (-.42, .42):
    m.box((.07, .65, .52), (x, 0, .27), col=IRON)
    m.path([(x - .035, 0, .52), (x + .035, 0, .52)], .325, IRON, 16, .75)
m.box((.14, .04, .18), (0, -.33, .48), col=BRASS)
add('chest', .5, bevel=.008, wood=w, metal=m)

m, g = MB(), MB()                                                    # stove
m.lathe([(.3, .18), (.36, .22), (.36, .85), (.4, .9), (.4, .95), (.001, .96)], None, grain('#2c2e2f', '#4a3a2e', 3), 18)
m.tube((0, .15, .9), (0, .15, 3.4), .08, col=IRON, n=10)
for a in (.8, 2.3, 3.9, 5.4):
    m.tube((.3 * math.cos(a), .3 * math.sin(a), .22), (.36 * math.cos(a), .36 * math.sin(a), 0), .035, col=IRON, n=5)
m.box((.34, .05, .3), (0, -.35, .55), col=IRON)
for i in range(4):
    g.box((.04, .02, .16), (-.09 + i * .06, -.38, .55), col=rgb('#ff8a34'))
add('stove', .6, metal=m, glow=g)

w, m = MB(), MB()                                                    # clock, stopped at ten past four
w.box((.44, .14, .95), (0, 0, 0), col=DARKW)
w.box((.52, .18, .07), (0, 0, .5), col=WOOD)
m.cone(.17, .17, .02, (0, -.08, .22), (math.pi / 2, 0, 0), rgb('#d8cfb4'), 24)
for a, l in ((2 * math.pi * 10 / 60, .14), (2 * math.pi * (4 + 1 / 6) / 12, .09)):
    m.box((.016, .012, l), (math.sin(a) * l / 2, -.1, .22 + math.cos(a) * l / 2), (0, a, 0), rgb('#15120f'))
m.tube((0, -.08, 0), (0, -.08, -.3), .01, col=BRASS, n=5)
m.cone(.06, .06, .02, (0, -.08, -.32), (math.pi / 2, 0, 0), BRASS, 16)
add('clock', .3, ground=None, wood=w, metal=m)

w, m = MB(), MB()                                                    # coat rack: one hook is empty
w.box((1.2, .05, .16), (0, 0, 0), col=DARKW)
for x in (-.4, 0, .4):
    m.path([(x, -.02, .02), (x, -.12, 0), (x, -.14, .07)], .012, BRASS, 5)
c = MB()
c.sheet(lambda u, v: ((-.22 + .44 * u) * (.35 + .65 * v ** .5), -.09 - .1 * math.sin(math.pi * u) - .02 * math.sin(u * 19), .05 - 1.05 * v), 14, 8, grain('#5a6468', '#3e484c', 3))
for v in c.bm.verts:
    v.co.x -= .4
add('hooks', .4, ground=None, wood=w, metal=m, cloth=c)

w, m = MB(), MB()                                                    # ladder to the lamp
for x in (-.25, .25):
    w.box((.07, .07, 3.5), (x, 0, 1.75), col=DARKW)
for i in range(10):
    w.tube((-.25, 0, .3 + i * .33), (.25, 0, .3 + i * .33), .025, col=WOOD, n=6)
add('ladder', .3, wood=w)
done('lighthouse')
