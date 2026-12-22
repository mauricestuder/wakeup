"""Things to collect: the six materials, the lost-cargo crate and a treasure chest."""
from lib import *

reset(31)
n_out = 0


def add(name, **parts):
    global n_out
    objs = [b.obj(f'{name}_{m}', m, .02 if m in ('paint', 'metal') else 0) for m, b in parts.items()]
    finish(objs, ao=.6, strength=.75, ground=-.05, rays=24)
    group(name, objs, (n_out * 2.5, 0, 0))
    for o in objs:
        o.location = (0, 0, 0)
    n_out += 1


ST, RU, DK = rgb('#8c969a'), rgb('#a5552c'), rgb('#22282c')
b = MB()                                         # scrap metal
b.box((1.1, .08, .8), (0, 0, .15), (.2, .15, .3), ST)
b.box((.9, .08, .6), (.2, .3, .3), (-.5, .3, 1.2), RU)
b.lathe([(.16, -.55), (.2, -.55), (.2, .55), (.16, .55), (.16, -.55)], Matrix.Translation((-.2, -.2, .32)) @ Euler((1.4, .3, .6)).to_matrix().to_4x4(), ST, 14)
b.cone(.32, .32, .14, (.35, -.35, .16), (.3, .2, 0), RU, 8, smooth=False)
b.cone(.13, .13, .16, (.35, -.35, .16), (.3, .2, 0), DK, 8)
b.path([(-.5, .4, 0), (-.3, .5, .5), (.1, .5, .7), (.3, .2, .5)], .05, ST, 6)
add('scrap', metal=b)

b, g = MB(), MB()                                # copper
b.ico(.5, (0, 0, .2), 3, rgb('#4a5450'), fn=rock_fn(3))
for i in range(9):
    a = i * 2.4
    b.ico(.17, (.42 * math.cos(a), .42 * math.sin(a), .22 + .3 * math.sin(i)), 2, rgb('#ff8a4a') if i % 3 else rgb('#4ad0a0'), fn=lambda p, i=i: rock_fn(i)(p))
add('copper', ore=b)

b, g = MB(), MB()                                # quartz
b.ico(.4, (0, 0, .05), 2, rgb('#6a6e70'), fn=rock_fn(5))
for i in range(8):
    a, t = i * 2.4, .65 if i else 0
    d = V((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t)))
    L, w = .75 - .04 * i, .13
    g.lathe([(w * .8, 0), (w, L * .72), (.01, L)], Matrix.Translation((0, 0, .1)) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), lambda p: mix(rgb('#a8c8d8'), rgb('#ffffff'), p.z), 6, smooth=False)
add('quartz', rock=b, crystal=g)

b = MB()                                         # sulphur
for i in range(7):
    a = i * 2.4
    r = .1 * i ** .7
    b.ico(.27, (r * math.cos(a) * 1.4, r * math.sin(a) * 1.4, .2 + .1 * (i % 3)), 2, rgb('#f2d81c') if i % 3 else rgb('#c89a14'), smooth=False, fn=rock_fn(i))
add('sulphur', ore=b)

b, g = MB(), MB()                                # glow crystal
b.ico(.35, (0, 0, 0), 2, rgb('#3a3a4a'), fn=rock_fn(6))
for i in range(7):
    a, t = i * 2.4, .7 if i else .05
    d = V((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t)))
    L, w = .95 - .06 * i, .12
    g.lathe([(w * .7, 0), (w, L * .7), (.01, L)], Matrix.Translation((0, 0, .05)) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), lambda p: mix(rgb('#0a8a9a'), rgb('#7affea'), p.z * 1.2), 5, smooth=False)
add('glowcrystal', rock=b, crystal=g)

b, g = MB(), MB()                                # abyss ore
b.ico(.55, (0, 0, .25), 3, rgb('#1c1826'), smooth=False, fn=rock_fn(8, 1.6))
for i in range(12):
    a, z = i * 2.4, -.5 + i / 8
    q = V((math.cos(a), math.sin(a), z)).normalized()
    g.ico(.12, rock_fn(8, 1.6)(q) * .55 + V((0, 0, .25)), 1, rgb('#ff3a6a'), smooth=False, fn=rock_fn(i))
add('abyssore', rock=b, crystal=g)

b, m, g = MB(), MB(), MB()                       # floating crate with lost cargo
b.box((1, 1, .8), (0, 0, .4), col=rgb('#f07a1c'))
for z in (.05, .75):
    m.box((1.08, 1.08, .1), (0, 0, z), col=DK)
for x in (-.5, .5):
    for y in (-.5, .5):
        m.box((.1, .1, .8), (x, y, .4), col=DK)
m.tube((0, 0, .8), (0, 0, 1.2), .04, col=ST)
g.ball(.12, (0, 0, 1.28), col=rgb('#ffe03a'))
add('crate', paint=b, metal=m, glow=g)

b, m, g = MB(), MB(), MB()                       # chest
b.box((1.4, .8, .6), (0, 0, .3), col=rgb('#7a4a22'))
b.box((1.4, .1, .75), (0, -.42, .95), (.3, 0, 0), rgb('#7a4a22'))
for x in (-.6, 0, .6):
    m.box((.1, .86, .64), (x, 0, .31), col=ST)
r = random.Random(2)
for i in range(60):
    m.cone(.1, .1, .03, (r.uniform(-.6, .6) * (1 if i < 40 else 1.7), r.uniform(-.3, .3) if i < 40 else r.uniform(.5, 1.1), .62 + r.random() * .1 if i < 40 else .03 + r.random() * .06),
           (r.uniform(-.6, .6), r.uniform(-.6, .6), 0), rgb('#ffc23a'), 10)
add('chest', wood=b, gold=m)
done('items')
