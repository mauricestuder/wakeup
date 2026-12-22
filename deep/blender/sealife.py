"""All other animals. The alpha of the colour is how strongly a vertex swims, flaps or pulses."""
from lib import *

reset(8)
n_out = 0
BLACK = rgb('#050607')


def add(name, ao=.8, strength=.6, gap=7, **parts):
    global n_out
    objs = [b.obj(f'{name}_{m}', m) for m, b in parts.items()]
    finish(objs, ao=ao, strength=strength, rays=18)
    group(name, objs, (n_out * gap, 0, 0))
    for o in objs:
        o.location = (0, 0, 0)
    n_out += 1


def tail(y0, L):
    return lambda y: max(0, min(1, (y0 - y) / L)) ** 1.4


def eyes(b, x, y, z, r, white=rgb('#e8e2b0')):
    for s in (-1, 1):
        b.ball(r, (s * x, y, z), (.6, 1, 1), white, 10)
        b.ball(r * .6, (s * (x + r * .36), y + r * .08, z), (.6, 1, 1), BLACK, 8)


# fusilier: small bright swarm fish
b = MB()
w = tail(.5, 1.6)
body(b, [(-.85, 0, .06, .02), (-.6, 0, .1, .05), (-.1, 0, .26, .11), (.35, 0, .28, .13), (.65, 0, .18, .1), (.85, -.02, .02, .02)],
     lambda t, up, p: mix(rgb('#e8f4ff'), mix(rgb('#1f7ae0'), rgb('#ffd23a'), max(0, up * 2 - .8)), .5 + up * 1.6)[:3] + (w(p.y),), 18, 12)
c = lambda u, v, p: rgb('#ffc21f', w(p.y))
fin(b, [(0, -.75, .06), (0, -.8, 0), (0, -.75, -.06)], [(0, -1.25, .34), (0, -1.0, 0), (0, -1.25, -.34)], c, 3, 6)
fin(b, [(0, .3, .25), (0, 0, .25), (0, -.4, .14)], [(0, .1, .42), (0, -.2, .36), (0, -.5, .24)], c, 2, 5)
eyes(b, .1, .55, .05, .06)
add('fusilier', skin=b)

# sea turtle: paddles flap
b = MB()
SH1, SH2, SK = rgb('#3a2c18'), rgb('#a87a3a'), rgb('#6f8a5a')


def shell(p):
    q = V((p.x * 1.15, p.y * 1.5, p.z * (.62 if p.z > 0 else .28)))
    q.x *= 1 - .28 * max(0, -p.y)
    return q


def shellcol(p):
    if p.z < -.02:
        return rgb('#d8c890')
    best = sorted(((p.x - (i % 3 - 1) * .8) ** 2 + (p.y - (i // 3 - 2) * .62 - .3 * (i % 3 != 1)) ** 2) for i in range(15))
    return mix(SH1, SH2, min(1, (best[1] - best[0]) * 3))


b.ico(1, (0, 0, 0), 4, shellcol, fn=shell)
b.ball(.3, (0, 1.85, .08), (.85, 1.25, .9), SK, 16)
b.tube((0, 1.2, 0), (0, 1.8, .05), .25, .22, SK)
eyes(b, .22, 1.98, .15, .06)
for s in (-1, 1):
    fin(b, [(s * .75, 1.15, 0), (s * .85, .85, -.05), (s * .85, .55, 0)], [(s * 2.3, .2, -.1), (s * 2.5, -.25, -.12), (s * 2.1, -.3, -.1)],
        lambda u, v, p: mix(SK, rgb('#c8d09a'), .5 + .5 * math.sin(u * 14) * math.sin(v * 9))[:3] + (u * 1.0,), 9, 5)
    fin(b, [(s * .6, -1.0, 0), (s * .5, -1.2, 0), (s * .3, -1.35, 0)], [(s * 1.25, -1.75, 0), (s * 1.1, -2.0, 0), (s * .75, -2.0, 0)],
        lambda u, v, p: SK[:3] + (u * .35,), 5, 4)
for o in [b]:
    for f in o.bm.faces:
        pass
add('turtle', skin=b)

# manta ray
b = MB()


def manta(u, v, top):
    x = u * 2 - 1
    ax = abs(x)
    front, back = 1.25 - 1.5 * ax ** 1.4, -1.0 + .75 * ax ** .8
    y = front + (back - front) * v
    th = .34 * (1 - ax) ** 1.3 * math.sin(math.pi * v ** .7) ** .8
    return V((x * 3, y, top * th))


for top in (1, -1):
    b.sheet(lambda u, v: manta(u, v, top), 36, 12,
            lambda u, v, p: (mix(rgb('#1c2a3a'), rgb('#dfe6ea'), max(0, .9 - abs(math.hypot(abs(p.x) - .7, p.y - .5) - .25) * 5) * .8) if top > 0 else
                             mix(rgb('#eef2f0'), rgb('#3a4650'), max(0, noise.noise(p * 2.5) * 2 - .4) + max(0, abs(p.x) - 2) * .8))[:3] + (max(0, abs(p.x) - .5) / 2.5,))
b.path([(0, -.95, 0), (0, -2, .02), (0, -3.4, 0)], lambda t: .06 - .05 * t, rgb('#1c2a3a'), 6)
for s in (-1, 1):
    fin(b, [(s * .38, 1.2, .05), (s * .5, 1.1, 0), (s * .62, 1.0, -.05)], [(s * .3, 1.85, -.1), (s * .38, 1.9, -.2), (s * .5, 1.75, -.25)], rgb('#24344a'), 4, 3)
eyes(b, .68, 1.0, .02, .07)
add('manta', skin=b)

# moon jelly
c1, c2 = rgb('#b48cff'), rgb('#ffd6ff')
b = MB()
prof = [(math.sin(a) * (1 + .03 * (a > 1.4)), math.cos(a) * .72) for a in [i / 12 * 1.75 for i in range(13)]]
b.lathe([(max(.01, r), z) for r, z in prof], None, lambda p: mix(c2, c1, .6 - p.z * .7 + .25 * math.cos(math.atan2(p.y, p.x) * 8))[:3] + (.25 + max(0, .7 - p.z) * .6,), 32)
b.lathe([(.01, .42), (.6, .2), (.9, -.08)], None, lambda p: c1[:3] + (.3 + max(0, .7 - p.z) * .4,), 24)
for i in range(4):
    a = i * math.pi / 2 + .4
    b.path([(.12 * math.cos(a) + .13 * math.sin(t * 1.3 + i) * t / 5, .12 * math.sin(a) + .13 * math.cos(t * 1.1 + i) * t / 5, .2 - t * .27) for t in range(11)],
           lambda t: .14 * (1 - t) + .02, lambda t, p: mix(c2, c1, t)[:3] + (t * .9,), 6, flat=.4)
for i in range(22):
    a = i * math.pi / 11
    L = 1.6 + .9 * math.sin(i * 2.7)
    b.path([(.93 * math.cos(a) * (1 - .25 * t / 8), .93 * math.sin(a) * (1 - .25 * t / 8), -.1 - t / 8 * L) for t in range(9)],
           .012, lambda t, p: c1[:3] + (.4 + t * .8,), 4)
add('jelly', ao=0, jelly=b)

# nautilus
b = MB()
AM = 13
R = lambda a: .95 * math.exp(.18 * (a - AM))


def naut(u, v):
    a = u * AM
    r, f, q = R(a), a - AM - .75, v * 2 * math.pi
    d = r * .55 + r * .5 * math.cos(q)
    return V((r * .5 * math.sin(q), d * math.cos(f), d * math.sin(f) + .2))


b.sheet(naut, 90, 18, lambda u, v, p: mix(rgb('#f4e6cc'), rgb('#b8441e'),
        max(0, .5 + 1.6 * math.sin(u * 75 + math.sin(v * 12) * .7)) * min(1, (1 - u) * 5) * (.2 + .8 * (math.cos(v * 6.28) > -.2))))
e = V(naut(1, .25)).lerp(V(naut(1, .75)), .5) + V((0, .05, .08))
b.ball(.5, e, (.85, 1, .9), rgb('#c8683a'), 16)
for s in (-1, 1):
    b.ball(.15, e + V((s * .4, .05, .12)), col=rgb('#f0e0b0'), n=10)
    b.ball(.07, e + V((s * .52, .08, .12)), col=BLACK, n=8)
for i in range(18):
    a, k = i * 2.4, .1 + .28 * math.sqrt(i / 18)
    p = e + V((k * math.cos(a), .35, k * math.sin(a) - .1))
    d = V((k * math.cos(a) * 1.0, .75 + .2 * math.sin(i), k * math.sin(a) * 1.1 - .2))
    b.path([p, p + d * .5, p + d + V((0, 0, .06))], lambda t: .045 - .03 * t, lambda t, q: mix(rgb('#d88a5a'), rgb('#ffe0c0'), t)[:3] + (t * .3,), 5)
add('nautilus', skin=b)

# reef shark
b = MB()
w = tail(.6, 3.6)
G1, G2 = rgb('#56656e'), rgb('#e6ebea')
body(b, [(-3.0, .12, .06, .04), (-2.5, .1, .14, .09), (-1.4, .05, .36, .27), (-.2, 0, .56, .46), (.9, 0, .55, .46), (1.8, .04, .42, .38), (2.5, .1, .22, .25), (2.95, .12, .02, .04)],
     lambda t, up, p: mix(G2, G1, .5 + (up + .15 + .15 * noise.noise(p * 1.5)) * 4)[:3] + (w(p.y),), 44, 20)
c = lambda u, v, p: mix(G1, rgb('#14181b'), max(0, u * 1.8 - .9))[:3] + (w(p.y),)
fin(b, [(0, .55, .5), (0, .1, .52), (0, -.35, .48)], [(0, -.35, 1.35), (0, -.5, 1.3), (0, -.55, 1.15)], c, 6, 6)
fin(b, [(0, -1.8, .35), (0, -2.0, .3), (0, -2.2, .25)], [(0, -2.25, .6), (0, -2.3, .55), (0, -2.35, .45)], c, 3, 4)
fin(b, [(0, -2.75, .2), (0, -3.0, .12), (0, -2.8, .02)], [(0, -4.1, 1.35), (0, -3.35, .2), (0, -3.6, -.6)], c, 7, 14)
for s in (-1, 1):
    fin(b, [(s * .38, .95, -.2), (s * .42, .6, -.25), (s * .4, .3, -.25)], [(s * 1.5, -.05, -.65), (s * 1.5, -.25, -.68), (s * 1.3, -.4, -.62)], c, 6, 5)
    fin(b, [(s * .2, -1.1, -.25), (s * .2, -1.3, -.22), (s * .15, -1.5, -.2)], [(s * .55, -1.65, -.5), (s * .5, -1.75, -.5), (s * .4, -1.8, -.45)], c, 3, 4)
    for k in range(5):
        b.box((.02, .025, .34), (s * (.462 - .008 * k), 1.0 + k * .11, .02), (0, s * -.05, .1), rgb('#22282c'))
    b.path([(s * .03, 2.5, -.12), (s * .2, 2.25, -.14), (s * .32, 1.95, -.2)], .018, rgb('#2a1c1c'), 5)
eyes(b, .27, 2.2, .14, .055, rgb('#0a0a0a'))
add('shark', skin=b)

# whale: only ever seen far away, or passing close by in the blue
b = MB()
w = tail(1, 9)
W1, W2 = rgb('#2c3c48'), rgb('#aebcc0')
body(b, [(-8.5, .1, .15, .12), (-7.4, .1, .38, .3), (-5, 0, .95, .8), (-1.5, -.1, 1.75, 1.6), (2, -.15, 2.0, 1.85), (5, 0, 1.65, 1.6), (7.3, .2, .95, 1.05), (8.4, .3, .1, .2)],
     lambda t, up, p: mix(W2, W1, .5 + (up + .3 + .2 * noise.noise(p * .8)) * 3 + (.35 * math.sin(math.atan2(p.x, -p.z - .1) * 26) if up < -.25 and p.y > 0 else 0))[:3] + (w(p.y),), 60, 40)
c = lambda u, v, p: mix(W1, rgb('#1a242c'), u)[:3] + (w(p.y),)
for s in (-1, 1):
    fin(b, [(s * .05, -8.0, .1), (s * .08, -8.4, .1), (s * .03, -8.7, .1)], [(s * 2.4, -9.6, .15), (s * 2.3, -9.9, .15), (s * .9, -9.4, .12)], c, 7, 6)
    fin(b, [(s * 1.5, 3.4, -.9), (s * 1.6, 2.8, -.95), (s * 1.5, 2.2, -.95)], [(s * 4.2, .4, -2.6), (s * 4.3, -.1, -2.7), (s * 3.9, -.4, -2.5)], c, 9, 6)
    b.path([(s * .2, 8.2, .1), (s * 1.0, 7.2, -.05), (s * 1.5, 5.4, .1), (s * 1.62, 4.6, -.1)], .05, rgb('#12181c'), 6)
    b.ball(.12, (s * 1.6, 4.5, .15), col=BLACK, n=8)
fin(b, [(0, -4.4, 1.0), (0, -4.9, .92), (0, -5.4, .85)], [(0, -5.3, 1.5), (0, -5.5, 1.45), (0, -5.7, 1.2)], c, 4, 4)
add('whale', ao=0, gap=8, skin=b)


def squid(name, L, mantle, head, c1, c2, n_glow, glow, arms, reach, thick, eye):
    """Mantle to the back (-Y), arms to the front (+Y)."""
    b, g = MB(), MB()
    body(b, [(-L, 0, .02, .02), (-L * .85, 0, mantle * .45, mantle * .45), (-L * .5, 0, mantle * .92, mantle * .9), (-L * .15, 0, mantle, mantle), (0, 0, mantle * .85, mantle * .85), (.05 * L, 0, head * .8, head * .8),
             (.16 * L, 0, head, head), (.27 * L, 0, head * .55, head * .55), (.3 * L, 0, .02, .02)],
         lambda t, up, p: mix(c1, c2, .45 + .35 * up + .5 * noise.noise(p * 3 / mantle) + .4 * max(0, noise.noise(p * 9 / mantle)))[:3] + (max(0, (-p.y / L - .55)) * .15,), 48, 24)
    for s in (-1, 1):
        fin(b, [(s * mantle * .1, -L * .99, 0), (s * mantle * .5, -L * .82, 0), (s * mantle * .82, -L * .6, 0)],
            [(s * mantle * .5, -L * 1.08, 0), (s * mantle * 2.1, -L * .86, 0), (s * mantle * 1.1, -L * .55, 0)],
            lambda u, v, p: mix(c1, c2, .4 + .4 * u)[:3] + (u * .3,), 6, 10)
        b.ball(eye, (s * head * .88, L * .15, 0), (.55, 1, 1), rgb('#d8c070') if not glow else rgb('#101820'), 14)
        b.ball(eye * .55, (s * (head * .88 + eye * .36), L * .15, 0), (.5, 1, 1), BLACK, 10)
    y0 = L * .25
    for i in range(arms):
        a = (i + .5) * 2 * math.pi / arms
        d = V((math.cos(a), 0, math.sin(a)))
        R1 = reach * (.85 + .15 * math.sin(i * 2.3))
        pt = lambda t: d * (head * .4 + head * 1.5 * math.sin(t * 2.2) * (.8 + .2 * math.sin(i))) + V((0, y0 + t * R1, .1 * math.sin(t * 5 + i) * thick * 3))
        b.path([pt(t / 14) for t in range(15)], lambda t: thick * (1 - t) ** .8 + .01, lambda t, p: mix(c2, c1, .3 + .4 * t)[:3] + (t ** 1.3 * .9,), 7)
        if not glow:
            for k in range(2, 13):           # suckers
                q = pt(k / 14)
                b.ball(thick * .42 * (1 - k / 15), q - d * thick * .85 * (1 - k / 14), col=rgb('#d8b8a0')[:3] + ((k / 14) ** 1.3 * .9,), n=6)
    for s in (-1, 1):
        pt = lambda t: V((s * (head * .3 + head * .9 * math.sin(t * 2.6)), y0 + t * reach * 1.9, -head * .2 + head * .5 * math.sin(t * 4 + s)))
        b.path([pt(t / 18) for t in range(19)], lambda t: thick * .72 if t < .82 else thick * (.72 + .9 * math.sin((t - .82) / .18 * math.pi)) + .01,
               lambda t, p: mix(c2, c1, .5)[:3] + (t ** 1.3 * 1.2,), 7)
    r = random.Random(5)
    for i in range(n_glow):
        y = -L * r.uniform(.1, .9)
        rad = mantle * (1 if y > -L * .5 else (1 + y / L) * 2) * .93
        a = r.uniform(0, 6.28)
        g.ball(mantle * r.uniform(.04, .11), (rad * math.cos(a), y, rad * math.sin(a)), col=glow, n=7)
    if glow:
        for i in range(arms):
            a = (i + .5) * 2 * math.pi / arms
            g.ball(thick * 1.1, V((math.cos(a), 0, math.sin(a))) * (head * .4 + head * 1.5 * math.sin(2.2) * (.8 + .2 * math.sin(i))) + V((0, y0 + reach * (.85 + .15 * math.sin(i * 2.3)), 0)),
                   col=glow[:3] + (.9,), n=8)
        add(name, skin=b, glow=g)
    else:
        add(name, gap=9, skin=b)


squid('glowsquid', 1.5, .34, .3, rgb('#5a1c5e'), rgb('#c878d8'), 46, rgb('#4affd8'), 8, .9, .055, .15)

# dumbo octopus
b = MB()
D1, D2 = rgb('#d8603a'), rgb('#ffc890')
body(b, [(-1.15, .1, .05, .05), (-.9, .12, .5, .5), (-.35, .12, .72, .7), (.2, .05, .66, .66), (.5, 0, .5, .55), (.62, -.02, .3, .35), (.66, -.02, .02, .02)],
     lambda t, up, p: mix(D1, D2, .4 + .35 * up + .5 * noise.noise(p * 3)), 30, 22)
for s in (-1, 1):
    fin(b, [(s * .5, -.2, .5), (s * .55, -.45, .5), (s * .45, -.7, .5)], [(s * 1.4, -.1, 1.0), (s * 1.6, -.6, .95), (s * 1.2, -1.0, .8)],
        lambda u, v, p: mix(D1, D2, u)[:3] + (u * .8,), 6, 6)
eyes(b, .5, .4, -.02, .16, rgb('#f8f4e0'))


def web(u, v):
    a = u * 2 * math.pi
    k = .55 + .45 * abs(math.cos(a * 4))
    r = .4 + v * (.75 * k + .1)
    return V((r * math.cos(a), .45 + v * 1.0 * k, r * math.sin(a) - .05))


b.sheet(web, 64, 8, lambda u, v, p: mix(D2, D1, .3 + v * .6)[:3] + (v * .4,))
add('dumbo', skin=b)

# spider crab, walks sideways, so it faces the camera (-Y side is drawn with more detail)
b = MB()
C1, C2 = rgb('#8a2f18'), rgb('#ff8a4a')
b.ico(.8, (0, 0, 1.25), 3, lambda p: mix(C1, C2, .5 + noise.noise(p * 3)), fn=lambda p: V((p.x * 1.05, p.y * .95, p.z * .6)) * (1 + .2 * noise.noise(p * 4)))
for i in range(26):
    a, k = i * 2.4, math.sqrt(i / 26) * .75
    p = V((k * math.cos(a), k * math.sin(a), 1.25 + .45 * math.sqrt(max(0, 1 - k * k))))
    b.tube(p, p + V((p.x * .2, p.y * .2, .2)), .05, .005, C2, 5)
for s in (-1, 1):
    for k in range(4):
        y = .55 - k * .36
        x1, x2, x3 = 1.7 + .1 * k, 2.5 + .1 * math.sin(k), 2.9 + .25 * math.cos(k * 2)
        c = lambda t, p: mix(C1, C2, .3 + .6 * abs(math.sin(t * 6)))[:3] + (min(1, abs(p.x) / 3) * .5,)
        b.path([(s * .6, y * .8, 1.2), (s * x1, y * 1.6, 2.15 - .1 * k), (s * x2, y * 2.1, 1.1), (s * x3, y * 2.4, 0)], lambda t: .11 - .07 * t, c, 7)
        b.ball(.12, (s * x1, y * 1.6, 2.15 - .1 * k), col=C2[:3] + (.28,), n=8)
    b.path([(s * .5, -.6, 1.15), (s * 1.1, -1.3, 1.3), (s * .75, -2.0, 1.0)], .13, C1, 8)
    b.ball(.24, (s * .7, -2.1, .98), (.8, 1.4, .8), C2, 10)
    for q in (-1, 1):
        b.tube((s * .7 + q * .1, -2.3, .98), (s * .7 + q * .05, -2.75, .98), .07, .02, rgb('#ffe0c0'), 6)
    b.tube((s * .2, -.7, 1.4), (s * .24, -.9, 1.7), .04, col=C1)
    b.ball(.08, (s * .24, -.92, 1.74), col=BLACK, n=8)
add('crab', skin=b)

# viperfish
b, g, t2 = MB(), MB(), MB()
w = tail(.8, 3)
F1, F2 = rgb('#0e1a24'), rgb('#4a7a8a')
body(b, [(-2.0, .05, .04, .03), (-1.5, .05, .1, .06), (-.5, .04, .24, .13), (.5, .02, .33, .2), (1.0, .08, .3, .2), (1.35, .16, .14, .15), (1.5, .2, .02, .03)],
     lambda t, up, p: mix(F1, F2, .35 + noise.noise(p * 4) + .3 * max(0, -up))[:3] + (w(p.y),), 34, 16)
b.path([(0, .7, -.22), (0, 1.1, -.42), (0, 1.55, -.32), (0, 1.75, -.18)], lambda t: .15 - .07 * t, lambda t, p: mix(F1, F2, .5 + noise.noise(p * 5)), 10, flat=.6)
c = lambda u, v, p: mix(F1, rgb('#7ab0c0'), u * .8)[:3] + (w(p.y),)
fin(b, [(0, -1.85, .1), (0, -2, .05), (0, -1.85, 0)], [(0, -2.6, .45), (0, -2.35, .05), (0, -2.6, -.35)], c, 4, 8)
fin(b, [(0, -.9, .22), (0, -1.2, .17), (0, -1.5, .13)], [(0, -1.2, .5), (0, -1.5, .42), (0, -1.7, .25)], c, 3, 5)
for s in (-1, 1):
    for i in range(5):
        y = 1.0 + i * .12
        t2.path([(s * (.16 - .02 * i), y, .02 + .02 * i), (s * (.18 - .02 * i), y + .06, -.15), (s * (.15 - .02 * i), y + .04, -.34 + .04 * (i % 2))], lambda t: .022 * (1 - t) + .003, rgb('#e6f0e0'), 5)
        t2.path([(s * (.12 - .012 * i), y + .15, -.33), (s * (.15 - .012 * i), y + .2, -.05), (s * (.12 - .012 * i), y + .17, .22 - .08 * (i % 2))], lambda t: .024 * (1 - t) + .003, rgb('#e6f0e0'), 5)
    g.ball(.085, (s * .17, 1.12, .24), (.6, 1, 1), rgb('#d8ff8a'), 10)
    for i in range(15):
        y = .8 - i * .19
        g.ball(.028, (s * .07, y, -.27 + .018 * i if i > 3 else -.28), col=rgb('#5ac8ff')[:3] + (w(y),), n=6)
b.path([(0, .75, .33), (0, 1.0, .85), (0, 1.5, 1.05), (0, 1.9, .8)], lambda t: .025 - .015 * t, lambda t, p: F2[:3] + (t * .15,), 5)
g.ball(.06, (0, 1.9, .78), col=rgb('#5affc8')[:3] + (.15,), n=8)
add('viper', skin=b, glow=g, bone=t2)

# siphonophore: a long glowing chain
b, g = MB(), MB()
S1, S2 = rgb('#2a6aff'), rgb('#ff7ae0')
pt = lambda t: V((.3 * math.sin(t * 9), 6 - t * 13, .9 * math.sin(t * 6)))
b.path([pt(t / 60) for t in range(61)], .06, lambda t, p: mix(S1, S2, t)[:3] + (t,), 6)
b.ball(.42, pt(0) + V((0, .3, 0)), (1, 1.5, 1), S2, 16)
for i in range(2, 60):
    t = i / 60
    p = pt(t)
    a = i * 1.9
    d = V((math.cos(a), .15, math.sin(a)))
    if i < 18:
        b.ball(.22, p + d * .28, (1, 1.3, 1), mix(S1, S2, t + .2)[:3] + (t,), 8)
    else:
        L = .7 + .9 * abs(math.sin(i * 1.3))
        b.path([p, p + d * .2 + V((0, 0, -.25 * L)), p + d * .25 + V((0, -.1, -L))], .02, mix(S1, S2, t)[:3] + (t,), 4)
        g.ball(.07, p + d * .1, col=mix(rgb('#5af0ff'), rgb('#ff6ad0'), t)[:3] + (t,), n=6)
        g.ball(.045, p + d * .25 + V((0, -.1, -L)), col=rgb('#ffe07a')[:3] + (t,), n=5)
add('siphon', ao=0, jelly=b, glow=g)

squid('squid', 7, 1.15, .95, rgb('#4a0f10'), rgb('#c04a34'), 0, None, 8, 6.5, .26, .42)
done('sealife')
