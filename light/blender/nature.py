"""Rocks and plants of the shore. Colour alpha = how far the wind bends that vertex."""
from lib import *

reset(12)


def rcol(k):
    a = grain('#6f706a', '#494c4a', .9, seed=k)
    return lambda p: mix(a(p), rgb('#4f5a3e'), max(0, min(.8, p.z * .5 - .1 + noise.noise(p * 2.2))))


for i in range(4):
    b, f = MB(), rock_fn(i + 1)
    k = (1, 1, .7) if i % 2 else (1, 1, 1)
    b.ico(1, sub=3, col=rcol(i), fn=lambda p: V((f(p).x, f(p).y * k[1], f(p).z * k[2])))
    add(f'rock{i}', .9, rock=b)
b, o = MB(), V((3, 9, 1))                                            # tall sea stack
b.ico(1, sub=4, col=grain('#5d5f5c', '#3b3e3f', .5, (1, 1, 3)),
      fn=lambda p: V((p.x * 3.4 * (1.2 - .5 * (p.z * .5 + .5)) * (1 + .5 * noise.noise(V((p.x, p.y, p.z * 4)) + o)), p.y * 3 * (1.2 - .5 * (p.z * .5 + .5)) * (1 + .5 * noise.noise(V((p.x * 2, p.y * 2, p.z * 5)) + o)), (p.z * .5 + .5) * 13 - 2)))
add('stack', 2, rock=b)

for t in range(2):                                                   # dead, wind-bent trees
    b = MB()
    bark = grain('#4f463c', '#2d2822', 2, (1, 1, .5), t)

    def branch(p, d, L, r, k):
        pts = [p]
        for i in range(5):
            d = (d + V((random.uniform(-.28, .28) + .13, random.uniform(-.28, .28), random.uniform(-.1, .16)))).normalized()
            pts.append(pts[-1] + d * L / 5)
        b.path(pts, lambda u: r * (1 - .7 * u), lambda u, q: bark(q)[:3] + ((3 - k) * .07 * u if k < 3 else 0,), 8 if k > 2 else 5 if k > 1 else 4)
        if k:
            for i in range(3 if k > 1 else 2):
                j = random.randint(2, 5)
                a = random.uniform(0, 6.28)
                branch(pts[j], (d + V((math.cos(a), math.sin(a), .35)) * .9).normalized(), L * .58, r * .42, k - 1)
    branch(V((0, 0, -.3)), V((.1, 0, 1)), 4.4 + t, .24, 3)
    for i in range(5):
        a = i * 1.25
        b.path([(0, 0, .35), (.35 * math.cos(a), .35 * math.sin(a), .1), (.8 * math.cos(a), .8 * math.sin(a), -.2)], lambda u: .13 - .09 * u, bark, 5)
    add(f'tree{t}', .7, rays=10, wood=b)


def tuft(name, n, h, w, spread, lo, hi, bend=.35):
    b = MB()
    for i in range(n):
        a, r = random.uniform(0, 6.28), spread * math.sqrt(random.random())
        x, y, H, q = r * math.cos(a), r * math.sin(a), h * random.uniform(.6, 1.1), random.uniform(0, 6.28)
        lx, ly = random.uniform(-.4, .5) * H * .6, random.uniform(-.4, .4) * H * .6
        s = V((math.cos(q), math.sin(q), 0)) * w
        P = lambda t: V((x + lx * t * t, y + ly * t * t, H * t - .04))
        c = [mix(rgb(lo), rgb(hi), t)[:3] + (bend * t * t,) for t in (0, .55, 1)]
        b.quad([P(0) - s, P(0) + s, P(.55) + s * .7, P(.55) - s * .7], [c[0], c[0], c[1], c[1]])
        b.quad([P(.55) - s * .7, P(.55) + s * .7, P(1)], [c[1], c[1], c[2]])
    o = b.obj(name + '_leaf', 'plant')
    finish([o], ao=0)
    e = group(name, [o])
    from lib import _out
    e.location = (_out[0] * 7, 0, 0)
    _out[0] += 1


tuft('grass', 26, .55, .02, .4, '#3a4030', '#a39a68')
tuft('reeds', 16, 1.5, .022, .35, '#3b4a34', '#b0a26c', .5)
tuft('kelp', 9, .5, .05, .5, '#2c3322', '#5a5a2c', .1)
b = MB()                                                             # low thorny bush
for i in range(18):
    a, e = random.uniform(0, 6.28), random.uniform(.2, 1.1)
    d = V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
    q = d * random.uniform(.5, .85)
    b.path([(0, 0, -.05), q * .5 + V((0, 0, .08)), q], lambda u: .018 - .011 * u, rgb('#4a4034', .05), 3)
    for j in range(9):
        p = q * random.uniform(.5, 1.05) + V([random.uniform(-.12, .12) for _ in range(3)])
        s, t = V([random.uniform(-1, 1) for _ in range(3)]).normalized() * .044, V([random.uniform(-1, 1) for _ in range(3)]).normalized() * .037
        c = mix(rgb('#3c4a35'), rgb('#6d7146'), random.random())[:3] + (.08,)
        b.quad([p - s, p + t, p + s, p - t], c, False)
o = b.obj('bush_leaf', 'plant')
finish([o], ao=0)
from lib import _out
group('bush', [o]).location = (_out[0] * 7, 0, 0)
_out[0] += 1
b = MB()                                                             # driftwood trunk, only decoration
b.path([(-1.8, 0, .16), (-.6, .15, .2), (.7, 0, .17), (1.7, -.25, .3)], lambda u: .2 - .08 * u, grain('#9a9382', '#6a6354', 2, (.5, 3, 3)), 9)
b.path([(.4, .05, .2), (.8, .5, .6), (.9, .8, .75)], lambda u: .09 - .06 * u, grain('#9a9382', '#6a6354', 2), 6)
add('trunk', .5, wood=b)
b = MB()                                                             # stones and shells
for i in range(9):
    a, r = random.uniform(0, 6.28), 1.1 * math.sqrt(random.random())
    b.ball(random.uniform(.05, .17), (r * math.cos(a), r * math.sin(a), .02), (1, 1.2, .55), rgb(random.choice(('#7d7c74', '#5b5f60', '#a39a86', '#cfc4ad'))), 4, rot=(0, 0, a))
add('pebbles', .3, rock=b)
done('nature')
