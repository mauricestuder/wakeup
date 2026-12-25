"""Soft shapes from formulas, turned into meshes. Every shape is a function p (n x 3) -> distance (minus is inside). Metres, x side (left +), y up, z forward."""
import numpy as np
from skimage.measure import marching_cubes

A = lambda *v: np.array(v, 'f4')
unit = lambda v: np.asarray(v, 'f4') / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def ball(c, r):
    """r: one number, or three for an ellipsoid"""
    c, r = A(*c), np.asarray(r, 'f4')
    if r.ndim == 0:
        return lambda p: np.linalg.norm(p - c, axis=1) - r

    def f(p):
        q = p - c
        k0, k1 = np.linalg.norm(q / r, axis=1), np.linalg.norm(q / (r * r), axis=1)
        return k0 * (k0 - 1) / (k1 + 1e-9)
    return f


def cone(a, b, r1, r2, sc=(1, 1, 1)):
    """a round bar from a to b. sc: stretched in x, y, z"""
    sc = A(*sc)
    a, b = A(*a) / sc, A(*b) / sc
    ab = b - a
    L = ab @ ab

    def f(p):
        q = p / sc - a
        t = np.clip(q @ ab / L, 0, 1)
        return (np.linalg.norm(q - t[:, None] * ab, axis=1) - (r1 + (r2 - r1) * t)) * sc.min()
    return f


def path(pts, rs):
    """a round bar through many points"""
    return union(*[cone(pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)], k=.004)


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def union(*fs, k=.02):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]:
            d = smin(d, g(p), k) if k else np.minimum(d, g(p))
        return d
    return f


def cut(f, g, k=.01):
    return lambda p: -smin(-f(p), g(p), k)


def meet(f, g, k=.01):
    return lambda p: -smin(-f(p), -g(p), k)


def box(c, half, r=.004, M=None):
    c, half = A(*c), A(*half)

    def f(p):
        q = p - c
        if M is not None:
            q = q @ M.T
        q = np.abs(q) - half + r
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f


def noise(p, seed=0):
    """smooth noise, about -1 to 1"""
    r = np.random.RandomState(seed)
    out = np.zeros(len(p), 'f4')
    for _ in range(7):
        out += np.sin(p @ (unit(r.randn(3)) * r.uniform(.7, 1.4) * 6.283).astype('f4') + r.uniform(0, 6.283))
    return out / 3.2


def grad(f, p, e=.0015):
    g = np.stack([f(p + A(*(e * (i == j) for j in range(3)))) - f(p - A(*(e * (i == j) for j in range(3)))) for i in range(3)], 1)
    return unit(g)


def mesh(f, lo, hi, h):
    """(points, normals, triangles)"""
    lo, hi = A(*lo), A(*hi)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + h * np.arange(n[i], dtype='f4') for i in range(3)]
    d = np.empty(n, 'f4')
    Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
    for i, x in enumerate(ax[0]):
        d[i] = f(np.stack([np.full(Y.size, x, 'f4'), Y.ravel(), Z.ravel()], 1)).reshape(Y.shape)
    v, t, _, _ = marching_cubes(d, 0, spacing=(h, h, h))
    v = (v + lo).astype('f4')
    for _ in range(2):
        g = grad(f, v)
        v = v - g * np.clip(f(v), -h, h)[:, None]
    g = grad(f, v, h * .6)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    if np.mean(np.sum(np.cross(b - a, c - a) * g[t[:, 0]], 1)) < 0:
        t = t[:, ::-1]
    return v, g, t.astype('u4')


def onto(f, p, n=14):
    """moves points onto a surface"""
    p = np.array(p, 'f4')
    for _ in range(n):
        p = p - grad(f, p) * f(p)[:, None] * .9
    return p


def spline(pts, n):
    """a smooth line through points"""
    P = np.array(pts, 'f4')
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[1:-1], axis=0), axis=1))])
    out = []
    for u in np.linspace(0, L[-1], n):
        i = min(np.searchsorted(L, u, 'right') - 1, len(L) - 2)
        t = (u - L[i]) / (L[i + 1] - L[i] + 1e-9)
        a, b, c, d = P[i:i + 4]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out, 'f4')


def ink(f, pts, w=.006, ends=(0, 0), n=None, closed=False, lift=.0016, raw=False, soft=0, base=None):
    """a drawn line on a surface: thick in the middle, thin at the ends. ends: how thick the two ends are (0 to 1)"""
    pts = np.array(pts, 'f4')
    n = n or max(6, int(np.linalg.norm(np.diff(pts, axis=0), axis=1).sum() / .008))
    c = pts if raw else spline(pts, n)
    if base:                       # a calm line on the smooth shape, then straight down onto the folds
        c = onto(base, c)
        N = grad(base, c, .003)
        for _ in range(3):
            c = c - N * np.clip(f(c), -.02, .02)[:, None]
    else:
        c = onto(f, c)
    for _ in range(soft):          # calm lines, also over folds
        q = c.copy()
        q[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4
        c = q
    if soft:
        c = c + grad(f, c, .006) * np.clip(-f(c), 0, .02)[:, None]
    n = len(c)
    N = grad(f, c, .003)
    if closed:
        T = unit(np.roll(c, -1, 0) - np.roll(c, 1, 0))
        k = np.ones(n)
    else:
        T = unit(np.gradient(c, axis=0))
        t = np.linspace(0, 1, n)
        k = np.sin(np.pi * np.clip(t, 0, 1)) ** .7
        k = np.maximum(k, np.where(t < .5, ends[0], ends[1]))
    B = unit(np.cross(N, T))
    W = (w * .5 * k)[:, None]
    low = c - N * .0006
    v = np.concatenate([low - B * W, c + N * (lift + W * .25), low + B * W])
    m = n if closed else n - 1
    tri = []
    for i in range(m):
        j = (i + 1) % n
        for o in (0, n):
            tri += [[o + i, o + j, o + n + i], [o + j, o + n + j, o + n + i]]
    return v.astype('f4'), np.concatenate([N, N, N]).astype('f4'), np.array(tri, 'u4')
