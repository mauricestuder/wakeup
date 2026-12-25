"""Quibbo, the frog. Makes ../models/quibbo.bin (needs numpy, scipy, scikit-image). At rest his arms hang down at the sides and he looks along +z."""
import os
import sys

import numpy as np

from pack import Figure
from shape import A, ball, box, cone, cut, grad, ink, meet, mesh, noise, onto, path, spline, step, union, unit

FINE = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
SKIN, CLOTH, WRAP, SASH, EYE, INK, SKULL, JAW = range(8)

# ---- the skeleton ----
B = dict(hips=(None, 0, .77, 0), spine=('hips', 0, .90, -.005), chest=('spine', 0, 1.02, -.01), neck=('chest', 0, 1.165, 0), head=('neck', 0, 1.235, .02), jaw=('head', 0, 1.30, .02))
up, lo = A(.72, -.69, -.04), A(.66, -.71, .25)
up, lo = unit(up), unit(lo)
arm = A(.135, 1.12, -.005)
fore = arm + up * .25
hand = fore + lo * .245
line = unit(A(0, 0, -1) - lo * (A(0, 0, -1) @ lo))                # from the index finger to the little one
palm = -unit(np.cross(lo, line))
thumbward = -line
H = lambda u, v, w=0: hand + lo * u + thumbward * v + palm * w     # a place in the hand: along, towards the thumb, out of the palm
FINGER = dict(a=(30, .126), b=(0, .138), c=(-30, .122))
JO = {}
for n, (deg, L) in FINGER.items():
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    base = dict(a=.036, b=0, c=-.036)[n]
    JO[n] = [H(.088 + c * L * t, base + s * L * t) for t in (0, .5, 1)]
c, s = np.cos(np.radians(66)), np.sin(np.radians(66))
JO['t'] = [H(.030 + c * .110 * t, .030 + s * .110 * t, .008) for t in (0, .55, 1)]
leg = A(.082, .752, 0)
shin = leg + unit(A(.37, -.93, .06)) * .355
foot = shin + unit(A(.35, -.93, -.07)) * .345
foot[1] = .092
toe = foot + A(.006, -.060, .118)
along = lambda t: leg + (shin - leg) * min(t, 1) + (foot - shin) * max(t - 1, 0)       # a place on the leg: 0 hip, 1 knee, 2 ankle
CUFF, DOWN = along(1.50), unit(foot - shin)


def bones(S, m):
    v = lambda par, p: (par, float(p[0] * m), float(p[1]), float(p[2]))
    B['clav' + S] = v('chest', A(.035, 1.125, 0))
    B['arm' + S], B['fore' + S], B['hand' + S] = v('clav' + S, arm), v('arm' + S, fore), v('fore' + S, hand)
    for n in 'abct':
        a, b = ('t1', 't2') if n == 't' else (n + '1', n + '2')
        B[a + S], B[b + S] = v('hand' + S, JO[n][0]), v(a + S, JO[n][1])
    B['leg' + S], B['shin' + S], B['foot' + S], B['toe' + S] = v('hips', leg), v('leg' + S, shin), v('shin' + S, foot), v('foot' + S, toe)


bones('L', 1), bones('R', -1)
KNOT = A(.022, .862, .118)
for t, (x, n) in dict(u=(.012, 6), v=(-.018, 5)).items():          # the two ends of the belt
    for i in range(n):
        B[f'{t}{i}'] = ('hips' if i == 0 else f'{t}{i - 1}', float(KNOT[0] + x), float(KNOT[1] - .01 - i * .075), float(KNOT[2] + .006))
fig = Figure(1.58, B, dict(L=line.tolist(), R=(line * A(-1, 1, 1)).tolist()))
flip = A(-1, 1, 1)


def mirror(M):
    v, n, t = M
    return v * flip, n * flip, t[:, ::-1]


other = lambda f: (lambda p: f(p * flip))
both = lambda f: (lambda p: f(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)))
two = lambda W: {(k[:-1] + 'R' if k[-1] == 'L' else k): v for k, v in W.items()}

# ---- the parts ----
torso = both(union(ball((0, 1.055, -.004), (.118, .115, .083)), ball((0, .93, 0), (.093, .13, .072)), ball((.052, 1.075, .045), (.062, .05, .042)), cone((.03, 1.13, -.012), (.128, 1.122, -.008), .05, .052),
                   cone((0, 1.10, -.008), (0, 1.27, .012), .078, .088), ball((.075, 1.0, -.045), (.05, .1, .035)), k=.035))
upper = union(cone(arm, arm + up * .13, .054, .047), cone(arm + up * .10, fore, .047, .040), ball(arm + up * .10 + A(.0, .012, .012), (.05, .04, .046)), cone(fore, fore + lo * .1, .042, .041), k=.02)
body = union(torso, both(upper), k=.03)

my = lambda z: 1.325 + .034 * step(.30, .02, z) ** 1.6 - .012 * step(.17, .28, z) - .16 * step(.012, -.055, z)          # height of the mouth
skull0 = both(union(ball((0, 1.372, -.006), (.128, .098, .125)), cone((0, 1.380, .065), (0, 1.356, .240), .094, .043, (1.40, 1, 1)), ball((.085, 1.425, -.012), (.058, .075, .07)),
                    cone((.040, 1.425, .172), (.100, 1.512, .012), .028, .042), cone((.098, 1.500, .012), (.116, 1.566, -.100), .044, .009), cone((.106, 1.492, -.03), (.110, 1.40, -.065), .050, .052), ball((0, 1.335, -.01), (.112, .07, .11)), k=.026))
EYE_C, EYE_R, EYE_D = A(.097, 1.424, .074), .071, unit(A(.80, .02, .60))
skull = meet(skull0, lambda p: my(p[:, 2]) - p[:, 1], .006)
jaw0 = union(cone((0, 1.278, .0), (0, 1.304, .208), .094, .040, (1.30, 1, 1)), ball((0, 1.250, .025), (.092, .075, .078)), k=.03)
jaw = meet(jaw0, lambda p: np.maximum(p[:, 1] - my(p[:, 2]) + .0015, -.02 - p[:, 2]), .005)
eye = both(ball(EYE_C, EYE_R))

fingers = [path(JO[n], (.021, .020, .025)) for n in 'abc'] + [ball(JO[n][2] - unit(JO[n][2] - JO[n][1]) * .006, .0315) for n in 'abc']
handf = union(ball(H(.052, .002), .040), cone(H(.0, 0), H(.085, 0), .034, .040), cone(H(.082, .034), H(.082, -.034), .029, .027), cone(H(.02, .012, .012), H(.045, .034, .012), .028, .026), *fingers[:3], path(JO['t'], (.024, .021, .025)), *fingers[3:], ball(JO['t'][2], .032), k=.011)

TOES = [(25, .130), (0, .150), (-25, .124)]
ty = .027
toes = []
for deg, L in TOES:
    c, s = np.cos(np.radians(deg + 4)), np.sin(np.radians(deg + 4))
    b = A(foot[0] + .005 + .034 * np.sign(deg), ty, .098)
    e = b + A(s, 0, c) * L
    toes += [cone(b, e, .026, .021), ball(e - A(s, 0, c) * .004, (.033, .0265, .036))]
footf = union(ball(foot * A(1, 0, 1) + A(0, .037, -.036), (.037, .037, .042)), cone(foot - DOWN * .06, foot, .038, .042), cone(foot + A(0, -.015, .01), foot * A(1, 0, 1) + A(.004, .032, .10), .040, .031, (1.3, 1, 1)), *toes, k=.016)
footf = meet(footf, lambda p: .002 - p[:, 1], .008)

trunk = both(union(ball((0, .80, 0), (.122, .088, .100)), path([along(t) for t in (-.02, .25, .6, .95, 1.22, 1.38)] + [along(1.50)], (.092, .108, .124, .130, .118, .088, .054)), k=.028))


def folds(p):
    q = np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)
    t = np.clip((q - leg) @ unit(foot - leg) / .69, 0, 1)          # how far down the leg
    c = leg + (foot - leg) * t[:, None]
    ang = np.arctan2(q[:, 2] - c[:, 2], q[:, 0] - c[:, 0])
    warp = noise(q * A(5, 4, 5), 3)
    # long folds that come from the crotch, short ones above the cuff
    a = np.abs(np.sin(ang * 2.0 + -t * 6 + warp * 1.6))
    b = np.abs(np.sin(ang * 4.5 + warp * 2.2 + t * 8))
    low = step(.52, .72, t)
    return .017 * (1 - a) ** 2 * step(.0, .14, t) * (1 - low * .5) + .013 * (1 - b) ** 2 * low


trousers = lambda p: meet(lambda q: trunk(q) + folds(q), lambda q: np.maximum((np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1) - CUFF) @ DOWN - .012, q[:, 1] - .868), .012)(p)


def bandage(a, b, r1, r2, turns, tilt, off=.0045, seed=0, wav=.0035):
    """strips wound around a limb: every turn lies a little over the last one"""
    a, b = A(*a), A(*b)
    ax, L = unit(b - a), np.linalg.norm(b - a)
    e1 = unit(np.cross(ax, A(0, .2, 1)))
    e2 = np.cross(ax, e1)

    def f(p):
        q = p - a
        t = q @ ax
        an = np.arctan2(q @ e2, q @ e1)
        u = (t / L + tilt * np.sin(an + .6)) * turns
        saw = u - np.floor(u)
        rr = r1 + (r2 - r1) * np.clip(t / L, 0, 1) + off * (1 - saw) + wav * np.sin(an * 2 + np.floor(u) * 2.4 + seed)
        d = np.linalg.norm(q - t[:, None] * ax, axis=1) - rr
        return np.maximum(d, np.maximum(-t, t - L)) * .8
    calm = cone(a, b, r1 + off * .8, r2 + off * .8)
    return f, (a, ax, L, e1, e2, turns, tilt, calm)


w_arm, i_arm = bandage(fore + lo * .055, hand + lo * .012, .050, .040, 5, .12, seed=1)
w_shin, i_shin = bandage(along(1.40), along(1.99), .050, .047, 5.5, .09, seed=2)
w_step, i_step = bandage(foot + A(0, -.024, .030), foot + A(.004, -.050, .102), .047, .040, 2.6, .10, seed=4)

waist = lambda p: np.linalg.norm(p[:, [0, 2]] / A(.112, .094), axis=1)
belt = lambda p: np.maximum(np.abs((waist(p) - 1.0) * .10) - .011, np.abs(p[:, 1] - .868 - .010 * np.sin(p[:, 0] * 14 + 1.0)) - .032 - .004 * np.sin(p[:, 0] * 40 + p[:, 2] * 30)) * .8
knot = union(ball(KNOT, (.030, .034, .021)), ball(KNOT + A(-.026, .012, -.010), (.026, .022, .016)), ball(KNOT + A(.028, .004, -.012), (.024, .024, .016)), k=.006)


# ---- which bone moves what ----
def limb(p, joints):
    """joints: [(bone, joint, direction, soft)] from the body outwards"""
    left, W = np.ones(len(p), 'f4'), {}
    for i, (b, j, d, soft) in enumerate(joints):
        t = step(-soft, soft, (p - A(*j)) @ unit(A(*d)))
        if i:
            W[joints[i - 1][0]] = left * (1 - t)
        left = left * t
    W[joints[-1][0]] = left
    return W, 1 - sum(W.values())


def body_w(p):
    s, y = np.where(p[:, 0] >= 0, 1, -1), p[:, 1]
    q = p * np.stack([s, np.ones(len(p)), np.ones(len(p))], 1)
    W, rest = limb(q, [('arm', arm, up, .05), ('fore', fore, up + lo, .045)])
    T = [step(.84, .93, y), step(.96, 1.06, y), step(1.13, 1.21, y), step(1.21, 1.27, y)]
    k = step(-.010, .022, torso(p) - upper(q))
    W = {b: x * k for b, x in W.items()}
    out, left = {}, 1 - sum(W.values())
    cl = left * step(.03, .12, q[:, 0]) * step(1.0, 1.1, y) * .75
    left = left - cl
    for n, t, b in zip(('hips', 'spine', 'chest', 'neck'), T, (1, 1, 1, 1)):
        out[n] = left * (1 - t)
        left = left * t
    out['head'] = left
    for S, m in (('L', s > 0), ('R', s < 0)):
        out['clav' + S], out['arm' + S], out['fore' + S] = cl * m, W['arm'] * m, W['fore'] * m
    return out


def hand_w(p):
    d = {}
    for n in 'abct':
        a, b, c = JO[n]
        d[n] = path(JO[n], (0, 0, 0))(p)
    dm = np.stack([d[n] for n in 'abct'], 1)
    near = np.argmin(dm, 1)
    out = {'handL': np.ones(len(p), 'f4')}
    for i, n in enumerate('abct'):
        a, b, c = JO[n]
        n1, n2 = ('t1', 't2') if n == 't' else (n + '1', n + '2')
        m = near == i
        t1, t2 = step(-.012, .016, (p - a) @ unit(b - a)) * m, step(-.014, .014, (p - b) @ unit(c - b)) * m
        out[n1 + 'L'], out[n2 + 'L'] = t1 * (1 - t2), t1 * t2
        out['handL'] = out['handL'] * (1 - t1)
    return out


def leg_w(p):
    s = np.where(p[:, 0] >= 0, 1, -1)
    q = p * np.stack([s, np.ones(len(p)), np.ones(len(p))], 1)
    W, rest = limb(q, [('leg', leg - A(0, .02, 0), shin - leg, .09), ('shin', shin, foot - leg, .075)])
    side = step(-.015, .035, np.abs(p[:, 0]))
    out = {'hips': rest + W['leg'] * (1 - side) + W['shin'] * (1 - side)}
    for S, m in (('L', s > 0), ('R', s < 0)):
        out['leg' + S], out['shin' + S] = W['leg'] * side * m, W['shin'] * side * m
    return out


foot_w = lambda p: limb(p, [('shinL', shin, foot - shin, .03), ('footL', foot + A(0, .02, 0), foot - shin, .02), ('toeL', toe - A(0, 0, .008), (0, 0, 1), .022)])[0]
only = lambda b: (lambda p: {b: np.ones(len(p), 'f4')})

# ---- everything together, for soft shadows in corners ----
whole = union(body, skull, jaw, trousers, both(handf), both(footf), k=0)


def ao(p, n, f=whole):
    out = np.ones(len(p), 'f4')
    for d, k in ((.02, .25), (.05, .35), (.11, .4)):
        out -= k * np.clip(1 - f(p + n * d) / d, 0, 1)
    return np.clip(out, 0, 1)


def put(M, W, part, a=None, width=1.0, shade=whole, pair=False):
    v, n, t = M
    o = 1 if shade is None else ao(v, n, shade)
    w = W(v)
    val = None if a is None else a(v, n)
    wd = width(v, n) if callable(width) else width
    fig.add(M, w, part, val, o, wd)
    if pair:
        fig.add(mirror(M), two(w), part, val, o, wd)


h = .0068 * FINE
# cream: throat, breast and belly
cream = lambda p, n: np.minimum(.074 + .018 * step(1.0, 1.12, p[:, 1]) - .02 * step(1.12, 1.2, p[:, 1]) + .03 * step(1.2, 1.28, p[:, 1]) - np.abs(p[:, 0]) + .006 * np.sin(p[:, 1] * 60), (p[:, 2] - .012) * 1.2)
put(mesh(body, (-.56, .84, -.17), (.56, 1.40, .17), h), body_w, SKIN, cream)
gape = lambda p, n: np.where((n[:, 1] < -.7) & (p[:, 2] > .02) & (p[:, 1] < my(p[:, 2]) + .004), -.02, .05)
put(mesh(skull, (-.22, 1.17, -.17), (.22, 1.62, .34), h * .8), only('head'), SKULL, gape)
put(mesh(jaw, (-.2, 1.19, -.12), (.2, 1.40, .30), h * .8), only('jaw'), JAW, lambda p, n: np.where((n[:, 1] > .7) & (p[:, 1] > my(p[:, 2]) - .008), -.02, .05))
put(mesh(eye, (0, 1.33, -.02), (.18, 1.50, .15), h * .7), only('head'), EYE, lambda p, n: np.ones(len(p)), .0, None)
fig.a[-1][:, 0] = 1
E_R = mesh(ball(EYE_C * flip, EYE_R), (-.18, 1.33, -.02), (0, 1.50, .15), h * .7)
put(E_R, only('head'), EYE, lambda p, n: -np.ones(len(p)), .0, None)
ha = np.stack([JO[n][2] for n in 'abct'] + [hand - lo * .04])
put(mesh(handf, ha.min(0) - .045, ha.max(0) + .045, h * .62), hand_w, SKIN, lambda p, n: np.full(len(p), -1.), .85, handf, True)
put(mesh(footf, foot + A(-.11, -.096, -.10), foot + A(.12, .075, .30), h * .7), foot_w, SKIN, None, .9, footf, True)
fig.a[-1][:, 0] = fig.a[-2][:, 0] = -.7
put(mesh(trousers, (-.47, .19, -.17), (.47, .885, .19), h * 1.05), leg_w, CLOTH, None, 1, trousers)
sw = lambda p: limb(p, [('foreL', fore, lo, .01), ('handL', hand + lo * .01, lo, .025)])[0]
b0 = np.stack([fore, hand])
put(mesh(w_arm, b0.min(0) - .06, b0.max(0) + .06, h * .62), sw, WRAP, None, .8, None, True)
put(mesh(w_shin, np.minimum(along(1.4), foot) - .07, np.maximum(along(1.4), foot) + .07, h * .62), foot_w, WRAP, None, .8, trousers, True)
put(mesh(w_step, foot + A(-.09, -.09, -.02), foot + A(.09, .04, .13), h * .55), foot_w, WRAP, None, .7, None, True)
put(mesh(belt, (-.15, .82, -.13), (.15, .92, .13), h * .8), only('hips'), SASH, None, .9, None)
put(mesh(knot, KNOT - .07, KNOT + .07, h * .55), only('hips'), SASH, None, .9, knot)

# the two ends of the belt: long flat pieces with a slanted end
for t, L, w0, w1 in (('u', .43, .026, .050), ('v', .35, .024, .045)):
    x0, y0, z0 = B[t + '0'][1:]

    def tail(p, L=L, w0=w0, w1=w1, x0=x0, y0=y0, z0=z0):
        y = (y0 - p[:, 1]) / L
        x = p[:, 0] - x0
        w = w0 + (w1 - w0) * np.clip(y, 0, 1)
        end = p[:, 1] - (y0 - L) - np.where(x > 0, 1.15, .15) * np.abs(x)
        return np.maximum(np.maximum(np.abs(x) - w, np.abs(p[:, 2] - z0 - .004 * np.cos(x * 90)) - .0055), np.maximum(-end * .7, p[:, 1] - y0 - .01))
    n = sum(1 for k in B if k[0] == t and k[1:].isdigit())
    J = [(f'{t}{i}', (x0, y0 - i * .075, z0), (0, -1, 0), .03) for i in range(n)]
    tw = lambda p, J=J: (lambda W, r: {**W, J[0][0]: W[J[0][0]] + r})(*limb(p, J))
    put(mesh(tail, (x0 - .065, y0 - L - .01, z0 - .02), (x0 + .065, y0 + .02, z0 + .02), h * .6), tw, SASH, None, .75, None)
    M = ink(tail, [(x0 - w0 * .2, y0 - .03, z0 + .02), (x0 - w1 * .15, y0 - L * .5, z0 + .02), (x0 + w1 * .1, y0 - L * .82, z0 + .02)], .005)
    put(M, tw, INK, None, 0, None)

# ---- drawn lines ----
def draw(f, W, lines, pair=True, **o):
    for pts, w, *ends in lines:
        M = ink(f, pts, w, ends[0] if ends else (0, 0), **o)
        put(M, W, INK, None, 0, None)
        if pair:
            m = mirror(M)
            fig.add(m, W(m[0]) if W is body_w or W is leg_w else two(W(M[0])), INK, None, 1, 0)


hw = only('head')
# around the eyes: where the eyeball comes out of the head
e1 = unit(np.cross(A(0, 1, 0), EYE_D))
e2 = np.cross(EYE_D, e1)
ring = []
for th in np.linspace(0, 2 * np.pi, 72, endpoint=False):
    r = e1 * np.cos(th) + e2 * np.sin(th)
    ph = np.linspace(.05, 2.4, 200)
    p = EYE_C + EYE_R * (np.cos(ph)[:, None] * EYE_D + np.sin(ph)[:, None] * r)
    ring.append(p[np.argmax(skull(p.astype('f4')) < 0)])
ring = np.array(ring, 'f4')
for _ in range(3):
    ring = (np.roll(ring, 1, 0) + ring * 2 + np.roll(ring, -1, 0)) / 4
F0 = unit(EYE_D * A(1, 0, 1))
S0 = -unit(np.cross(A(0, 1, 0), F0))
ex, ey = (ring - EYE_C) @ S0 / EYE_R, (ring - EYE_C) @ A(0, 1, 0) / EYE_R
under = np.flatnonzero(ey + ex * .42 < .50)
k = under[np.argmax(np.diff(np.concatenate([[under[-1] - 72], under])))]
low = ring[[(k + i) % 72 for i in range(len(under))]]
draw(skull, hw, [(low, .012, (.9, .9))], raw=True, lift=.003)
lid = []
for x in np.linspace(-1.35, 1.30, 26):
    q = EYE_C + EYE_R * (S0 * x + A(0, 1, 0) * (.50 - .42 * x) + F0 * 1.6)
    ray = q[None] - F0[None] * np.linspace(0, 3.2, 400)[:, None] * EYE_R
    lid.append(ray[np.argmax(np.minimum(skull(ray.astype('f4')), ball(EYE_C, EYE_R)(ray.astype('f4'))) < 0)])
draw(union(skull, ball(EYE_C, EYE_R), k=.006), hw, [(np.array(lid, 'f4'), .021, (.12, .3))], raw=True, soft=5, lift=.006)
# the mouth, from the tip to the corner of the smile
side = []
for z in np.linspace(.31, .008, 40):
    p = np.stack([np.linspace(0, .2, 200, dtype='f4'), np.full(200, my(A(z))[0]), np.full(200, z, 'f4')], 1)
    d = skull0(p.astype('f4'))
    if d[0] < 0:
        side.append(p[np.argmax(d > 0)])
tip = np.array(side, 'f4')
front = np.array([A(0, tip[0][1], tip[0][2] + .006)] + side[1:] + [side[-1] + A(-.004, .012, -.012), side[-1] + A(-.010, .020, -.020)], 'f4')
draw(skull0, hw, [(front[::3], .0095, (.9, 0))], lift=.003)
draw(skull0, hw, [([(.022, 1.398, .275), (.032, 1.392, .258)], .008, (.6, .2)), ([(.052, 1.405, .19), (.060, 1.388, .185)], .005), ([(.03, 1.425, .13), (.018, 1.418, .155)], .005), ([(.118, 1.345, -.03), (.112, 1.31, -.045)], .0055)], n=8)
draw(jaw0, only('jaw'), [([(.05, 1.262, .13), (.075, 1.262, .08), (.082, 1.27, .03)], .005), ([(.0, 1.268, .16), (.03, 1.264, .145)], .004)])
# breast, ribs, belly
draw(body, body_w, [([(.012, 1.045, .1), (.05, 1.030, .1), (.088, 1.050, .07)], .0055), ([(.022, 1.150, .1), (.055, 1.140, .09), (.09, 1.142, .06)], .005, (.5, 0)), ([(.026, .985, .1), (.05, .978, .09)], .004), ([(.024, .938, .1), (.046, .932, .09)], .004), ([(.078, 1.0, .06), (.068, .965, .07)], .0045), ([(.084, .975, .05), (.074, .94, .06)], .004)])
draw(body, body_w, [([(0, 1.085, .1), (0, 1.04, .1)], .0045), ([(0, 1.0, .1), (0, .955, .1), (0, .905, .1)], .0045)], pair=False)
draw(body, body_w, [([arm + up * .045 + A(.02, .02, .07), arm + up * .09 + A(-.01, -.02, .07), arm + up * .13 + A(-.03, -.04, .05)], .0055), ([arm + up * .19 + A(.03, .02, .05), arm + up * .23 + A(.0, .0, .06)], .005), ([arm + A(-.055, -.055, .055), arm + A(-.03, -.09, .04)], .006)])
# hands: palm and knuckles
draw(handf, hand_w, [([H(.075, .040, .05), H(.045, .018, .05), H(.025, .022, .05)], .0055), ([H(.085, -.040, .05), H(.060, -.012, .05), H(.035, .002, .05)], .005), ([H(.095, .018, -.05), H(.080, .017, -.05)], .0045), ([H(.095, -.018, -.05), H(.080, -.017, -.05)], .0045), ([H(.05, -.02, .05), H(.035, -.012, .05)], .004)])
draw(footf, foot_w, [([(.143, .08, .135), (.140, .08, .108)], .005), ([(.112, .08, .135), (.114, .08, .108)], .005)])
# trousers: folds from the crotch over the thigh, wrinkles above the cuff
def onleg(t, deg, r=.17):
    c, an = along(t), np.radians(deg)
    return c + A(np.cos(an), np.cos(an) * .36, np.sin(an)) * r


F = [([(.02, 118), (.22, 95), (.50, 52)], .0075), ([(.06, 135), (.36, 112), (.78, 84)], .008), ([(.30, 20), (.62, 8), (.90, 14)], .0065), ([(.86, 118), (1.02, 88), (1.04, 52)], .007), ([(.72, 60), (.84, 40), (.88, 14)], .0055),
     ([(1.42, 120), (1.24, 112), (1.10, 124)], .0075, (.8, 0)), ([(1.42, 82), (1.22, 72), (1.12, 86)], .0075, (.8, 0)), ([(1.42, 45), (1.26, 40), (1.16, 28)], .007, (.8, 0)), ([(1.42, 5), (1.25, 0), (1.12, 10)], .0065, (.8, 0)), ([(1.42, 165), (1.25, 172), (1.12, 160)], .0065, (.8, 0)),
     ([(1.42, -40), (1.24, -52), (1.10, -44)], .0075, (.8, 0)), ([(1.42, -85), (1.22, -96), (1.06, -84)], .0075, (.8, 0)), ([(1.42, -130), (1.24, -126), (1.10, -140)], .007, (.8, 0)), ([(.04, -118), (.30, -92), (.60, -48)], .0075), ([(.84, -110), (1.0, -80), (1.02, -40)], .0065)]
F = [([onleg(*q) for q in x[0]], *x[1:]) for x in F]
draw(trousers, leg_w, F, base=trunk)
cuff = np.array([CUFF - DOWN * .004 + (A(.93, .35, 0) * np.cos(t) + A(0, 0, 1) * np.sin(t)) * .09 for t in np.linspace(0, 6.283, 48, endpoint=False)], 'f4')
draw(trousers, leg_w, [(cuff, .008)], closed=True, raw=True, lift=.002, soft=2)


# the edge of every strip of the bandages
def strips(f, info, W, w=.0052):
    a, ax, L, e1, e2, turns, tilt, calm = info
    for k in range(1, int(turns + 1)):
        for s0, s1 in ((-.2, 2.4), (2.9, 5.6)):
            an = np.linspace(s0, s1, 24)
            t = (k / turns - tilt * np.sin(an + .6)) * L
            ok = (t > .003) & (t < L - .003)
            if ok.sum() > 6:
                p = a + ax * t[:, None] + (e1 * np.cos(an)[:, None] + e2 * np.sin(an)[:, None]) * .055
                draw(f, W, [(p[ok].astype('f4'), w, (.45, .25))], raw=True, base=calm, lift=.003)


strips(w_arm, i_arm, sw), strips(w_shin, i_shin, foot_w), strips(w_step, i_step, foot_w)
draw(belt, only('hips'), [([(-.10, .875, .06), (-.05, .862, .1), (.0, .858, .11)], .005), ([(.05, .858, .1), (.09, .865, .07), (.11, .872, .02)], .005), ([(-.11, .858, .03), (-.12, .872, -.02)], .005), ([(.06, .862, -.09), (.0, .872, -.1), (-.06, .864, -.09)], .005)], pair=False)
draw(knot, only('hips'), [([KNOT + A(-.022, .022, .03), KNOT + A(-.010, .004, .03), KNOT + A(-.014, -.022, .03)], .006), ([KNOT + A(.022, .024, .03), KNOT + A(.014, .0, .03), KNOT + A(.02, -.02, .03)], .006)], pair=False)
# the head as in the drawing: flat and wide, with a long snout
WIDE, PIV = A(1.24, .90, 1.0), A(0, 1.29, 0)


def flat(v):
    q = (v - PIV) * WIDE + PIV
    z = np.maximum(v[:, 2] - .12, 0)
    q[:, 2] += .62 * z * z / (z + .04)
    return q


HEAD_BONES = [list(B).index(b) for b in ('head', 'jaw')]
for i in range(len(fig.v)):
    k = np.where(np.isin(fig.i[i], HEAD_BONES), fig.w[i], 0).sum(1)[:, None]
    if k.max() > 0:
        v = np.asarray(fig.v[i], 'f8')
        fig.v[i] = (v + (flat(v) - v) * k).astype('f4')
        n = np.asarray(fig.n[i], 'f8')
        fig.n[i] = unit(n + (unit(n / WIDE) - n) * k).astype('f4')
# longer legs and a longer body. Feet, hands and head keep their size, they only move up
LEGS, BODY = .100, .050
UP = {b: LEGS + BODY for b in B if b[:-1] in ('clav', 'arm', 'fore', 'hand', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2', 't1', 't2') and b[-1] in 'LR' or b in ('neck', 'head', 'jaw')}
UP.update({b: LEGS + BODY * .25 for b in B if b[0] in 'uv' and b[1:].isdigit()})
KNEE, WAIST, NECK = .10, .752, 1.13


def rise(y):
    a, b = np.clip((y - KNEE) / (WAIST - KNEE), 0, 1), np.clip((y - WAIST) / (NECK - WAIST), 0, 1)
    return LEGS * a + BODY * b, 1 + LEGS / (WAIST - KNEE) * ((y > KNEE) & (y < WAIST)) + BODY / (NECK - WAIST) * ((y > WAIST) & (y < NECK))


names = list(B)
fix = np.array([b in UP for b in names])
upv = np.array([UP.get(b, 0) for b in names])
for i in range(len(fig.v)):
    v, n = np.asarray(fig.v[i], 'f8'), np.asarray(fig.n[i], 'f8')
    d, grow = rise(v[:, 1])
    w, m = fig.w[i], fix[fig.i[i]]
    free = (w * ~m).sum(1)
    v[:, 1] += d * free + (w * m * upv[fig.i[i]]).sum(1)
    n[:, 1] /= 1 + (grow - 1) * free
    fig.v[i], fig.n[i] = v.astype('f4'), unit(n).astype('f4')
for b, (par, x, y, z) in list(B.items()):
    fig.head['bones'][b] = (par, x, float(y + (UP[b] if b in UP else rise(np.array(y))[0])), z)
fig.head['height'] += LEGS + BODY
fig.head['eye'] = dict(c=(flat(EYE_C[None])[0] + A(0, LEGS + BODY, 0)).tolist(), r=EYE_R, d=EYE_D.tolist(), s=WIDE.tolist())
fig.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../models/quibbo.bin'))
