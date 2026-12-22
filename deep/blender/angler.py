"""The giant anglerfish. Moving parts: jaw (opens around X), lure (stalk and bulb)."""
from lib import *

reset(6)
DARK, MID, PALE = rgb('#120e14'), rgb('#3d3038'), rgb('#7a5a50')
MOUTH, TOOTH, LURE = rgb('#5a1418'), rgb('#e9e4c4'), rgb('#a8fff0')
bend = lambda y: max(0, min(1, (-y - .6) / 4)) ** 1.5

SIL = [(-5.0, .35, .28, .1), (-4.2, .3, .4, .22), (-3.2, .25, .75, .5), (-2, .2, 1.6, 1.2), (-.6, .15, 2.35, 1.95), (.7, .25, 2.5, 2.2), (1.8, .5, 2.05, 2.05),
       (2.6, .95, 1.35, 1.6), (3.05, 1.3, .7, 1.0), (3.2, 1.4, .05, .1)]


def lipz(y):                        # the mouth line, from the corner of the mouth to the snout
    return .05 + .3 * max(0, y - .3)


def skin(t, up, p):
    n = noise.noise(p * 1.7) + .5 * noise.noise(p * 5)
    c = mix(DARK, MID, .5 + n * .8 + .2 * up)
    c = mix(c, PALE, max(0, -up - .35) * .8 + max(0, noise.noise(p * 3.3) - .35) * 1.5)
    return c[:3] + (bend(p.y),)


b = MB()
body(b, SIL, skin, 80, 56)
for v in b.bm.verts:                # carve the mouth, add lumps
    p = v.co
    if p.y > .1 and p.z < lipz(p.y):
        k = min(1, (p.y - .1) / .5) * min(1, (lipz(p.y) - p.z) / .12)
        q = V((p.x * .62, min(p.y, .5 + .15 * (p.y - .5)), lipz(p.y) - .1 - (lipz(p.y) - p.z) * .55))
        v.co = p.lerp(q, k)
    else:
        n = p.normalized()
        v.co += n * (.16 * noise.noise(p * 1.6) + .11 * noise.noise(p * 3.7) + .05 * noise.noise(p * 9))
b.paint(b.bm.verts[:], lambda p: mix(MOUTH, DARK, .3 + noise.noise(p * 3)) if p.y > .32 and p.z < lipz(p.y) - .1 and abs(p.x) < 1.45 else skin(0, (p.z - .2) / 2.3, p), True)
# brows over the eyes
for s in (-1, 1):
    b.ico(.62, (s * 1.42, 1.75, 1.62), 3, lambda p: mix(DARK, MID, .5 + noise.noise(p * 3)), fn=lambda p: V((p.x * .8, p.y, p.z * .8)) * (1 + .3 * noise.noise(p * 3)))
# warts and spines
r = random.Random(3)
for i in range(70):
    y, a = r.uniform(-3.2, 2), r.uniform(.6, 5.7)
    t = (y + 5) / 8.2
    k = min(range(200), key=lambda j: abs(spline(SIL, j / 199)[0] - y))
    _, z, h, w = spline(SIL, k / 199)
    p = V((w * math.sin(a), y, z - h * math.cos(a)))
    if y > .1 and p.z < lipz(y) + .3:
        continue
    n = V((math.sin(a) / w, 0, -math.cos(a) / h)).normalized()
    if r.random() < .5:
        b.ball(r.uniform(.05, .16), p, col=mix(MID, PALE, r.random())[:3] + (bend(y),), n=7)
    else:
        b.tube(p - n * .05, p + n * r.uniform(.2, .5) + V((0, -.15, 0)), .05, .008, mix(DARK, PALE, .5)[:3] + (bend(y),), 5)
fc = lambda u, v, p: mix(MID, rgb('#8a4a3a'), u * .9 + .3 * math.sin(v * 40))[:3] + (max(bend(p.y), .02) + u * .12,)
fin(b, [(0, -4.6, .75), (0, -4.95, .35), (0, -4.6, -.05)], [(0, -6.4, 2.0), (0, -7.1, .4), (0, -6.3, -1.3)], fc, 8, 16)
fin(b, [(0, -1.6, 1.9), (0, -2.6, 1.3), (0, -3.5, .85)], [(0, -2.6, 3.5), (0, -3.7, 2.7), (0, -4.3, 1.6)], fc, 6, 12)
fin(b, [(0, -2.3, -1.2), (0, -2.9, -.7), (0, -3.5, -.3)], [(0, -3.4, -2.3), (0, -4, -1.6), (0, -4.3, -.8)], fc, 6, 10)
for s in (-1, 1):
    fin(b, [(s * 1.85, -.5, .5), (s * 1.95, -.7, 0), (s * 1.8, -.8, -.5)], [(s * 3.0, -1.9, 1.2), (s * 3.3, -2.2, 0), (s * 2.8, -1.9, -1.1)],
        lambda u, v, p: mix(MID, rgb('#8a4a3a'), u + .3 * math.sin(v * 30))[:3] + (u * .22,), 6, 12)
hull = b.obj('body', 'skin')

b = MB()                            # upper teeth
for i in range(25):
    a = math.pi * (i + .5) / 25
    x, y = 1.62 * math.cos(a), .75 + 2.05 * math.sin(a) ** .8
    L = r.uniform(.45, 1.0) * (1.25 if 5 < i < 19 else .8)
    p = V((x, y, lipz(y) + .12))
    q = p + V((x * -.04, .1, -L))
    b.path([p, p.lerp(q, .5) + V((x * .06, .1, 0)), q], lambda t: .085 * (1 - t) + .008, TOOTH, 6)
teeth = b.obj('teeth', 'bone')

# lower jaw
b = MB()


def jaw(u, v):
    a = math.pi * u
    lip = V((1.75 * math.cos(a), .35 + 2.95 * math.sin(a) ** .8, .15 + .45 * math.sin(a) ** 2))
    keel = V((0, .2 + 1.3 * math.sin(a), -1.75 + .15 * math.sin(a)))
    p = lip.lerp(keel, v)
    out = V((math.cos(a), .9 * math.sin(a), -.5)) * .75 * math.sin(math.pi * min(1, v * 1.05)) ** .8
    p += out
    return p + p.normalized() * (.1 * noise.noise(p * 2) + .06 * noise.noise(p * 6))


b.sheet(jaw, 44, 14, lambda u, v, p: mix(mix(DARK, MID, .5 + noise.noise(p * 2)), PALE, v * .5 + max(0, noise.noise(p * 4)) * .5))
b.sheet(lambda u, v: jaw(u, v) * .93 + V((0, .02, .05)), 30, 10, lambda u, v, p: mix(MOUTH, DARK, .2 + v * .4))
b.path([(0, .1, -.5), (0, 1.0, -.4), (0, 1.9, -.25), (0, 2.4, -.05)], lambda t: .55 - .3 * t, rgb('#7a2226'), 10, flat=.45)
jawo = b.obj('jaw', 'skin')
b = MB()
for i in range(23):
    a = math.pi * (i + .5) / 23
    p = V(jaw((i + .5) / 23, 0)) * .985
    L = r.uniform(.55, 1.25) * (1.2 if 5 < i < 17 else .7)
    q = p + V((-p.x * .1, .12, L))
    b.path([p - V((0, 0, .1)), p.lerp(q, .5) + V((p.x * .04, .1, 0)), q], lambda t: .095 * (1 - t) + .008, TOOTH, 6)
jt = b.obj('jawteeth', 'bone')

b, g = MB(), MB()                   # eyes
for s in (-1, 1):
    g.ball(.33, (s * 1.62, 2.05, 1.5), col=rgb('#e8f59a'), n=18)
    b.ball(.17, (s * 1.86, 2.2, 1.52), (.55, 1, 1), rgb('#020202'), 12)
eyes = g.obj('eyes', 'glow')
pup = b.obj('pupils', 'skin')

b = MB()                            # lure
st = [(0, .9, 2.55), (0, 1.0, 3.7), (0, 1.8, 4.75), (0, 3.1, 5.0), (0, 4.2, 4.5), (0, 4.6, 3.75)]
b.path([spline(st, t / 16) for t in range(17)], lambda t: .15 - .1 * t, lambda t, p: mix(MID, PALE, t)[:3] + (t * .25,), 8)
lure = b.obj('lure', 'skin')
b = MB()
b.ico(.36, (0, 4.62, 3.45), 3, LURE[:3] + (.25,), fn=lambda p: V((p.x, p.y, p.z * 1.25)))
for i in range(6):
    a = i * 1.047
    b.path([(.15 * math.cos(a), 4.62 + .15 * math.sin(a), 3.1), (.3 * math.cos(a), 4.62 + .3 * math.sin(a), 2.8), (.2 * math.cos(a), 4.62 + .2 * math.sin(a), 2.45)],
           lambda t: .03 * (1 - t) + .008, LURE[:3] + (.3,), 5)
bulb = b.obj('bulb', 'glow')
b = MB()                            # glowing spots along the side
for s in (-1, 1):
    for i in range(9):
        y = -4 + i * .5
        k = min(range(200), key=lambda j: abs(spline(SIL, j / 199)[0] - y))
        _, z, h, w = spline(SIL, k / 199)
        b.ball(.055, (s * w * .96, y, z + h * .22), col=rgb('#58e0ff')[:3] + (bend(y),), n=7)
spots = b.obj('spots', 'glow')

objs = [hull, teeth, eyes, pup, jawo, jt, lure, bulb, spots]
finish(objs, ao=1.4, strength=.8)
for o in (jawo, jt):
    pivot(o, (0, .2, .1))
for o in (lure, bulb):
    pivot(o, (0, .9, 2.4))
group('angler', objs)
done('angler')
