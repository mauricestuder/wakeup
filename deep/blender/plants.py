"""Plants and corals. The alpha of the vertex colour is how far a vertex sways."""
from lib import *

reset(11)
out = []


def add(name, **parts):
    """parts: material -> MB"""
    objs = [b.obj(f'{name}_{m}', m) for m, b in parts.items()]
    finish(objs, ao=.6, strength=.7, ground=0, rays=20)
    group(name, objs, (len(out) * 4, 0, 0))
    for o in objs:
        o.location = (0, 0, 0)
    out.append(name)


def kelp(name, H, seed):
    b = MB()
    rnd = random.Random(seed)
    g1, g2 = rgb('#2f5520'), rgb('#8fa83a')
    for st in range(3):
        ph, h = rnd.random() * 6, H * rnd.uniform(.7, 1)
        ox, oy = rnd.uniform(-.5, .5), rnd.uniform(-.5, .5)
        pt = lambda t: V((ox + .5 * math.sin(t * 4 + ph) * t, oy + .4 * math.cos(t * 3 + ph) * t, t * h))
        b.path([pt(i / 9) for i in range(10)], .04, lambda t, p: mix(g1, g2, p.z / H)[:3] + (min(1, p.z / 10),), 5)
        n = int(h * 2.6)
        for i in range(1, n + 1):
            t = i / n
            p = pt(t)
            a = i * 2.4 + ph
            d, up = V((math.cos(a), math.sin(a), 0)), V((0, 0, 1))
            sd = d.cross(up)
            L = rnd.uniform(.7, 1.15) * (1 - .3 * t)
            c = lambda k: mix(g1, g2, t * .6 + k)[:3] + (min(1, p.z / 10 + k * .1),)
            m = p + d * L * .5 + up * .22 * L
            e = p + d * L + up * .05 * L
            b.quad([p, m - sd * .15 * L, e, m + sd * .15 * L], [c(0), c(.25), c(.5), c(.25)])
    add(name, plant=b)


kelp('kelpA', 9, 1)
kelp('kelpB', 13, 2)
kelp('kelpC', 6, 3)

b = MB()                                         # sea grass
for i in range(26):
    a, r = random.random() * 6.3, random.random() ** .5 * .7
    p = V((r * math.cos(a), r * math.sin(a), 0))
    h, d, w = random.uniform(.5, 1.2), V((math.cos(a * 3), math.sin(a * 3), 0)), .035
    s = V((-d.y, d.x, 0)) * w
    c0, c1 = rgb('#1f4d2a'), rgb('#7fc05a', .15)
    q = p + d * .1 * h + V((0, 0, h * .5))
    e = p + d * .35 * h + V((0, 0, h))
    cm = mix(c0, c1, .5)
    b.quad([p - s, p + s, q + s, q - s], [c0, c0, cm, cm])
    b.quad([q - s, q + s, e], [cm, cm, c1])
add('grass', plant=b)


def fan(name, c1, c2, seed, spread=.8):
    b = MB()
    r = random.Random(seed)

    def br(p, d, l, w, k):
        q = p + d * l
        b.tube(p, q, w, w * .72, mix(c1, c2, 1 - k / 5)[:3] + (min(.12, q.z * .04),), 5, cap=k == 0)
        if k:
            for _ in range(3):
                br(q, (d + V((r.uniform(-spread, spread), r.uniform(-.25, .25), r.uniform(-.2, .5)))).normalized(), l * .76, w * .68, k - 1)
    br(V((0, 0, -.1)), V((0, 0, 1)), .5, .1, 4)
    add(name, plant=b)


fan('fanRed', rgb('#7a1f1c'), rgb('#ff7a45'), 3)
fan('fanPurple', rgb('#46226e'), rgb('#d873e6'), 5, .9)


def tuft(name, stem, tip, n, seed, tall=1.3):
    a, g = MB(), MB()
    r = random.Random(seed)
    for _ in range(n):
        x, y, h = r.gauss(0, .3), r.gauss(0, .3), r.uniform(.4, tall)
        e = V((x * 1.6, y * 1.6, h))
        a.tube((x, y, -.2), e, .05, .07, stem, 7)
        g.ball(.095, e, (1, 1, .7), tip, 8)
    add(name, plant=a, glow=g)


tuft('tuftCyan', rgb('#5a6a70'), rgb('#28f0dc'), 14, 1)
tuft('tuftPink', rgb('#8a3a34'), rgb('#ff5aa8'), 12, 2)
tuft('tuftGold', rgb('#54603a'), rgb('#ffd24a'), 10, 3, .9)

b = MB()                                         # brain coral
b.ico(.9, (0, 0, .25), 4, lambda p: mix(rgb('#7a5a2c'), rgb('#e8c060'), .5 + 1.6 * math.sin(p.x * 13 + 5 * noise.noise(p * 2.3)) * .35),
      fn=lambda p: V((p.x, p.y, p.z * .75)) * (1 + .035 * math.sin(p.x * 13 + 5 * noise.noise(p * 2.3)) + .1 * noise.noise(p * 1.5)))
add('brain', skin=b)

b = MB()                                         # table coral
for k, (z, r, x, y) in enumerate(((.9, 1.3, 0, 0), (.55, .9, .7, .3), (1.25, .8, -.5, .2))):
    b.path([(x * .3, y * .3, -.2), (x * .7, y * .7, z * .5), (x, y, z)], lambda t: .12 + .18 * t * t, rgb('#5f6fae'), 8)
    b.lathe([(.05, -.12), (r * .8, -.02), (r, .05), (r * .97, .1), (r * .5, .06), (.02, .05)],
            Matrix.Translation((x, y, z)), lambda p, x=x, y=y, r=r: mix(rgb('#4a5aa8'), rgb('#b8d0ff'), math.hypot(p.x - x, p.y - y) / r), 22)
add('table', skin=b)

b = MB()                                         # barrel sponges
for x, y, r, h in ((0, 0, .5, 1.3), (.8, .3, .35, .9), (-.5, .7, .3, .7)):
    b.lathe([(r * .7, -.1), (r * .95, h * .3), (r, h * .7), (r * .85, h), (r * .7, h), (r * .6, h * .5), (.02, h * .35)],
            Matrix.Translation((x, y, 0)), lambda p: mix(rgb('#8a2f5a'), rgb('#ff8a6a'), p.z / 1.3), 20)
add('sponge', skin=b)

b = MB()                                         # anemone
b.lathe([(.4, -.1), (.38, .3), (.45, .4), (.02, .42)], None, rgb('#a83a6a'), 16)
for i in range(34):
    a, r = i * 2.4, .42 * math.sqrt(i / 34)
    p = V((r * math.cos(a), r * math.sin(a), .4))
    d = V((math.cos(a) * r * 1.4, math.sin(a) * r * 1.4, .5))
    b.path([p, p + d * .5, p + d + V((0, 0, -.03))], lambda t: .045 - .015 * t, lambda t, q: mix(rgb('#d85a90'), rgb('#ffe0c0'), t)[:3] + (t * .14,), 5)
add('anemone', plant=b)

a, g = MB(), MB()                                # tube worms at the hot vents
r = random.Random(8)
for i in range(16):
    x, y, h = r.gauss(0, .35), r.gauss(0, .35), r.uniform(.7, 2)
    e = V((x * 1.5, y * 1.5, h))
    a.path([(x, y, -.2), (x * 1.1, y * 1.1, h * .5), e], .06, rgb('#e8e0d0'), 6)
    for k in range(5):
        q = V((math.cos(k * 1.26), math.sin(k * 1.26), 0)) * .07
        a.tube(e, e + q + V((0, 0, .3)), .045, .01, rgb('#ff2a1c', .06), 5)
add('worms', plant=a)

a, g = MB(), MB()                                # air plant: gives oxygen bubbles
a.path([(0, 0, -.2), (.1, 0, .4), (0, .05, .8)], lambda t: .16 - .06 * t, rgb('#2f7a5a'), 8)
for k in range(6):
    q = k * math.pi / 3
    d = V((math.cos(q), math.sin(q), 0))
    s = V((-d.y, d.x, 0))
    a.sheet(lambda u, v: d * (.1 + u * 1.3) + s * (v - .5) * 1.1 * math.sin(math.pi * min(1, u * .93 + .07)) + V((0, 0, .15 + .55 * math.sin(u * 2.2) - .15 * abs(v - .5))),
            6, 4, lambda u, v, p: mix(rgb('#1f6a4a'), rgb('#8af0b0'), u)[:3] + (u * .1,))
for k in range(5):
    g.ball(.26 if k else .34, (.32 * math.cos(k * 1.57) * (k > 0), .32 * math.sin(k * 1.57) * (k > 0), .95 + (.18 if not k else 0)), col=rgb('#9ff8ff'), n=14)
add('airplant', plant=a, glow=g)

a, g = MB(), MB()                                # deep: glowing spiral whips
for i in range(5):
    q = i * 1.3
    h = 2 + i * .5
    a.path([(.25 * math.cos(q) + .3 * math.sin(t * 2 + i) * t / 6, .25 * math.sin(q) + .3 * math.cos(t * 2 + i) * t / 6, t * h / 9 - .1) for t in range(10)],
           lambda t: .05 - .03 * t, lambda t, p: rgb('#3a2a5a', t * .3), 5)
    for t in range(3, 10):
        g.ball(.05, (.25 * math.cos(q) + .3 * math.sin(t * 2 + i) * t / 6, .25 * math.sin(q) + .3 * math.cos(t * 2 + i) * t / 6, t * h / 9 - .1), col=rgb('#7a5aff', t / 9 * .3), n=6)
add('whips', plant=a, glow=g)
done('plants')
