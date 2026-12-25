"""Turns 3D models into drawings with the same recipe as the fighters: three hard tones and a highlight per colour, shadows
that go to navy, near black ink that is thick outside and thin inside. Used by crowd.py, ring.py and temple.py.
Needs: numpy numba scipy scikit-image trimesh embreex pillow"""
import numpy as np, numba as nb, trimesh, os
from multiprocessing import get_context
from skimage.measure import marching_cubes
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
from PIL import Image

INK = np.array([26, 22, 19], np.float32) / 255; LIGHT = np.array([-.42, .72, .55]); LIGHT = LIGHT / np.linalg.norm(LIGHT)
rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255 if isinstance(c, str) else np.asarray(c, np.float32)
mix = lambda a, b, t: rgb(a) * (1 - t) + rgb(b) * t
# ---- colours. A palette is dark, middle, light, highlight. pal() makes one out of the light colour, the way the fighters have them
PAL, NAMES = [], {}
def pal(name, light, dark=None, mid=None, hi=None, n=(13., 13., 13.), amp=.10, hk=.92):
    l = rgb(light); d = mix(l * .42, '#2c3a50', .50) if dark is None else rgb(dark); m = mix(l * .74, '#3f4a60', .22) if mid is None else rgb(mid); h = np.clip(mix(l * 1.12, '#f6e7a4', .30), 0, 1) if hi is None else rgb(hi)
    NAMES[name] = len(PAL); PAL.append((*d, *m, *l, *h, *n, amp, hk)); return NAMES[name]
def M(name): return NAMES[name] if isinstance(name, str) else name

# ---- noise ----
@nb.njit(inline='always', cache=True)
def _h(x, y, z):
    n = (x * 374761393 + y * 668265263 + z * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1103515245) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.
@nb.njit(inline='always', cache=True)
def ns1(x, y, z):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); u, v, w = x - i, y - j, z - k; u, v, w = u * u * (3 - 2 * u), v * v * (3 - 2 * v), w * w * (3 - 2 * w)
    a = _h(i, j, k) * (1 - u) + _h(i + 1, j, k) * u; b = _h(i, j + 1, k) * (1 - u) + _h(i + 1, j + 1, k) * u; c = _h(i, j, k + 1) * (1 - u) + _h(i + 1, j, k + 1) * u; d = _h(i, j + 1, k + 1) * (1 - u) + _h(i + 1, j + 1, k + 1) * u
    return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w
@nb.njit(parallel=True, cache=True)
def _ns(p, f, o):
    r = np.empty(len(p), np.float32)
    for i in nb.prange(len(p)): r[i] = ns1(p[i, 0] * f[0] + o, p[i, 1] * f[1] + o * 1.7, p[i, 2] * f[2] - o)
    return r
@nb.njit(cache=True)
def _ns0(p, f, o):
    r = np.empty(len(p), np.float32)
    for i in range(len(p)): r[i] = ns1(p[i, 0] * f[0] + o, p[i, 1] * f[1] + o * 1.7, p[i, 2] * f[2] - o)
    return r
CHILD = [False]                                           # in a helper process there is only one thread
def _child(): CHILD[0] = True
def ns(p, f=10., o=0.): return (_ns0 if CHILD[0] else _ns)(np.ascontiguousarray(p, np.float64), np.broadcast_to(np.asarray(f, np.float64), 3).copy(), float(o))

# ---- models ----
def T(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    m = trimesh.transformations.euler_matrix(rx, ry, rz, 'sxyz'); m[:3, :3] = m[:3, :3] @ np.diag(np.broadcast_to(np.asarray(s, float), 3)); m[:3, 3] = x, y, z; return m
def box(x, y, z, w, h, d): m = trimesh.creation.box((w, h, d)); m.apply_translation((x, y, z)); return m           # x, y, z: the middle
def cyl(a, b, r, r2=None, n=20):
    a, b = np.array(a, float), np.array(b, float); d = b - a; l = np.linalg.norm(d); m = lathe([(0, 0), (r, 0), (r if r2 is None else r2, l), (0, l)], n); m.apply_transform(trimesh.geometry.align_vectors([0, 1, 0], d / l)); m.apply_translation(a); return m
def lathe(pts, n=28, sx=1, sz=1, turn=0):                 # turns a line of (radius, height) around the upright axis
    pts = np.array(pts, float); a = np.arange(n) / n * 2 * np.pi + turn; v = np.stack([np.outer(pts[:, 0], np.cos(a)) * sx, np.repeat(pts[:, 1:2], n, 1), np.outer(pts[:, 0], np.sin(a)) * sz], -1).reshape(-1, 3); f = []
    for i in range(len(pts) - 1):
        for j in range(n): q, r = i * n + j, i * n + (j + 1) % n; f += [(q, q + n, r), (r, q + n, r + n)]
    m = trimesh.Trimesh(v, f, process=False); m.update_faces(m.area_faces > 1e-12); return m
def extrude(poly, d, z=0):                                # a flat shape with thickness d
    from shapely.geometry import Polygon
    m = trimesh.creation.extrude_polygon(Polygon(poly).buffer(0), d, engine='earcut'); m.apply_translation((0, 0, z)); return m
def tube(path, r, n=10):
    p = np.array(path, float); r = np.broadcast_to(r, len(p)); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; u = np.cross(t, [0.03, .05, 1.]); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(t, u); a = np.arange(n) / n * 2 * np.pi
    v = p[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None]); f = [q for i in range(len(p) - 1) for j in range(n) for q in ((i * n + j, i * n + n + j, i * n + (j + 1) % n), (i * n + (j + 1) % n, i * n + n + j, i * n + n + (j + 1) % n))]
    m = trimesh.Trimesh(v.reshape(-1, 3), f, process=False); return m
def join(*m): return trimesh.util.concatenate([q for q in m if q is not None])
# soft balls and tubes that melt into each other: (a, b, r1, r2, scale, k). Folds for cloth: fold=(depth, how fine)
@nb.njit(parallel=True, cache=True)
def _field(o, h, nx, ny, nz, q, fd, ff):
    F = np.empty((nx, ny, nz), np.float32)
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                X, Y, Z = o[0] + i * h, o[1] + j * h, o[2] + k * h; s, K = 0., q[0, 11]
                for m in range(len(q)):
                    e = q[m]; px, py, pz = (X - e[0]) / e[8], (Y - e[1]) / e[9], (Z - e[2]) / e[10]; bx, by, bz = (e[3] - e[0]) / e[8], (e[4] - e[1]) / e[9], (e[5] - e[2]) / e[10]; t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9); t = min(1., max(0., t)); px -= bx * t; py -= by * t; pz -= bz * t
                    l = np.sqrt(px * px + py * py + pz * pz); d = l - e[6] - (e[7] - e[6]) * t; g = np.sqrt((px * e[8]) ** 2 + (py * e[9]) ** 2 + (pz * e[10]) ** 2); d *= min(3., g / (l + 1e-6)) if l > 1e-5 else min(e[8], e[9], e[10]); s += np.exp(-d / K) if d < 20 * K else 0.
                d = -K * np.log(s) if s > 1e-8 else 20 * K
                if fd > 0: n = ns1(X * ff, Y * ff * .55 + X * ff * .4, Z * ff); d += fd * (1 - abs(2 * n - 1)) ** 3
                F[i, j, k] = d
    return F
def soft(parts, h=.010, k=.02, fold=(0, 1)):
    q = np.array([[*a, *b, r1, r2, *np.broadcast_to(s, 3), k] for a, b, r1, r2, s in [(p[0], p[1] if p[1] is not None else p[0], p[2], p[3] if len(p) > 3 and p[3] is not None else p[2], p[4] if len(p) > 4 else 1) for p in parts]], np.float64)
    R = np.maximum(q[:, 6], q[:, 7])[:, None] * q[:, 8:11] + k * 2 + h * 2; lo = np.minimum(q[:, :3], q[:, 3:6]) - R; hi = np.maximum(q[:, :3], q[:, 3:6]) + R; lo, hi = lo.min(0), hi.max(0); n = np.ceil((hi - lo) / h).astype(int) + 1
    F = _field(lo, h, *n, q, *map(float, fold)); v, f, nn, _ = marching_cubes(F, 0, spacing=(h,) * 3); m = trimesh.Trimesh(v + lo, f[:, ::-1], process=False); m.vertex_normals = nn; return m

class Scene:
    def __init__(s): s.p = []
    # mat: palette. paint(p, n): gives (palette, part) for every point in the model's own coordinates, a change of part draws a line. smooth: round, no lines at the edges of the triangles
    def add(s, m, mat, tf=None, paint=None, smooth=False, line=1., own=None, shade=0., seed=0.):
        if m is None: return s
        tf = np.eye(4) if tf is None else tf; v = np.asarray(m.vertices, np.float64); f = np.asarray(m.faces); w = v @ tf[:3, :3].T + tf[:3, 3]; q = np.linalg.inv(tf[:3, :3]).T
        if smooth: a = np.asarray(m.vertex_normals) @ q.T; a /= np.linalg.norm(a, axis=1)[:, None] + 1e-9; N = a[f]
        else: a = np.cross(w[f[:, 1]] - w[f[:, 0]], w[f[:, 2]] - w[f[:, 0]]); a /= np.linalg.norm(a, axis=1)[:, None] + 1e-12; N = np.repeat(a[:, None], 3, 1)
        s.p.append(dict(w=w[f].astype(np.float32), v=v[f].astype(np.float32), N=N.astype(np.float32), mat=M(mat), paint=paint, smooth=smooth, line=line, own=own, shade=shade, seed=seed)); return s
    def build(s):
        s.W = np.concatenate([p['w'] for p in s.p]); s.V = np.concatenate([p['v'] for p in s.p]); s.N = np.concatenate([p['N'] for p in s.p]); s.O = np.concatenate([np.full(len(p['w']), i, np.int32) for i, p in enumerate(s.p)])
        s.e = rtcs.EmbreeScene(); TriangleMesh(s.e, s.W.copy()); s.eps = 2e-3; return s
    def cast(s, o, d, far=None):
        r = s.e.run(np.ascontiguousarray(o, np.float32), np.ascontiguousarray(d, np.float32), output=1, query='INTERSECT') if far is None else s.e.run(np.ascontiguousarray(o, np.float32), np.ascontiguousarray(d, np.float32), dists=np.full(len(o), far, np.float32), query='OCCLUDED')
        return r

def _strip(a):
    S, X, D, sm, ao, light, far = _G; X, D = X[a[0]:a[1]], D[a[0]:a[1]]; n = len(X); O = np.full(n, -1, np.int32); sub = np.zeros(n, np.int32); mat = np.zeros(n, np.int16); t = np.zeros(n, np.float32); Z = np.full(n, 1e6, np.float32); Nn = np.zeros((n, 3), np.float32); P = np.zeros((n, 3), np.float32); ln = np.zeros(n, np.float32)
    r = S.cast(X, D); tri = r['primID']; h = np.nonzero(tri >= 0)[0]
    if not len(h): return O, sub, mat, t, Z, Nn, P, ln
    q = tri[h]; u, v = r['u'][h][:, None], r['v'][h][:, None]; w = 1 - u - v; b = lambda A: A[q, 0] * w + A[q, 1] * u + A[q, 2] * v; p = b(S.W); l = b(S.V); nn = b(S.N); nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9; bk = (nn * D[h]).sum(1) > .02 * np.linalg.norm(D[h], axis=1); nn[bk] *= -1
    ob = S.O[q]; O[h] = ob; Z[h] = np.linalg.norm(p - X[h], axis=1) if far else -p[:, 2]; Nn[h] = nn; P[h] = l; m = np.zeros(len(h), np.int16); sb = np.zeros(len(h), np.int32); sh = np.zeros(len(h), np.float32); lw = np.zeros(len(h), np.float32)
    for i in np.unique(ob):
        g = np.nonzero(ob == i)[0]; o = S.p[i]; m[g] = o['mat']; lw[g] = o['line']; sh[g] = o['shade']; P[h[g]] += o['seed'] * 3.7
        if o['paint']:
            z = o['paint'](l[g].astype(np.float64), nn[g]); m[g] = z[0]; sb[g] = z[1]
            if len(z) > 2: sh[g] += z[2]
    e = nn * S.eps * 2; lit = (nn * light).sum(1); on = lit > -.05; s = np.zeros(len(h), bool); s[on] = S.cast(p[on] + e[on], np.broadcast_to(light, (on.sum(), 3)).copy(), 60.) != -1 if on.any() else 0
    tt = lit * .5 + .5; tt = np.where(s, np.minimum(tt, .30 + tt * .12), tt)
    if ao:                                                # dark where things are close to each other
        R = np.random.default_rng(5); k = 5; c = np.zeros(len(h), np.float32)
        for i in range(k): x = R.normal(size=(len(h), 3)); x /= np.linalg.norm(x, axis=1)[:, None]; x += nn * 1.02; c += S.cast(p + e, x, ao) != -1
        c = c / k; sh = sh - c * .0; ln[h] = lw; Z2 = c
    else: ln[h] = lw; Z2 = np.zeros(len(h), np.float32)
    t[h] = tt + sh; sub[h] = sb; mat[h] = m; A = np.zeros(n, np.float32); A[h] = Z2; return O, sub, mat, t, Z, Nn, P, ln, A

@nb.njit(parallel=True, cache=True)
def _tones(mat, t, P, A, pal):
    n = len(t); C = np.empty((n, 3), np.float32)
    for i in nb.prange(n):
        q = pal[mat[i]]; x, y, z = P[i]; a = ns1(x * q[12] + 5, y * q[13], z * q[14]) - .5; b = ns1(x * q[12] * 2.4, y * q[13] * 2.1 + 9, z * q[14] * 2.4) - .5; v = t[i] + a * q[15] * 1.6 + b * q[15] * .7 - A[i] * .22
        e = 0 if v < .40 else 3 if v < .60 else 6
        if v + b * .5 > q[16] and v > .72: e = 9
        k = 1. if v > .24 else .80                        # the darkest corners
        C[i, 0], C[i, 1], C[i, 2] = q[e] * k, q[e + 1] * k, q[e + 2] * k
    return C
@nb.njit(parallel=True, cache=True)
def _edges(I, H, Z, N, L, lw, pw):
    h, w = I.shape; R = np.zeros((h, w), np.float32)
    for y in nb.prange(1, h - 1):
        for x in range(1, w - 1):
            r = 0.; a = I[y, x]
            for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                b = I[y + dy, x + dx]
                if a != b:
                    g = abs(Z[y, x] - Z[y + dy, x + dx]); f = 1. if (a < 0 or b < 0 or g > .16) else .78 if g > .035 else .56; r = max(r, f * max(L[y, x], L[y + dy, x + dx]))
                elif a >= 0 and H[y, x]:
                    d = N[y, x, 0] * N[y + dy, x + dx, 0] + N[y, x, 1] * N[y + dy, x + dx, 1] + N[y, x, 2] * N[y + dy, x + dx, 2]
                    if d < .86: r = max(r, .46 * L[y, x])
            if r == 0 and a >= 0 and not H[y, x] and 4 < x < w - 5 and 4 < y < h - 5 and I[y, x - 3] == a and I[y, x + 3] == a and I[y - 3, x] == a and I[y + 3, x] == a:
                c = (N[y, x + 3, 0] - N[y, x - 3, 0]) + (N[y - 3, x, 1] - N[y + 3, x, 1])       # a fold: the surface bends inwards
                if c < -.42: r = min(.5, (-c - .42) * 1.1) * L[y, x]
            if r > 0:
                j = ns1(x * .013 * 900 * pw, y * .013 * 900 * pw, 3.); k = ns1(x * .05 * 900 * pw, y * .05 * 900 * pw, 8.); dn = 1.18 if N[y, x, 1] < -.2 else 1.; R[y, x] = r * lw * (.62 + .62 * j + .22 * k) * dn
    return R
@nb.njit(parallel=True, cache=True)
def _ink(R, m):
    h, w = R.shape; C = np.zeros((h, w), np.float32)
    for y in nb.prange(h):
        for x in range(w):
            c = 0.
            for j in range(max(0, y - m), min(h, y + m + 1)):
                for i in range(max(0, x - m), min(w, x + m + 1)):
                    r = R[j, i]
                    if r > 0: d = r - np.sqrt((i - x) ** 2 + (j - y) ** 2) + .5; c = max(c, d)
            C[y, x] = min(1., c)
    return C

_G = None
# the picture on the plane z = zp between x0, x1, y0, y1, seen from cam. px: dots per metre. top: seen straight from above (y is then -z)
def draw(S, x0, x1, y0, y1, px, zp=0., cam=(0, 2., 9.5), line=.0125, ss=2, ao=.16, wob=1., top=False, light=LIGHT, over=None, jobs=4, ink=INK):
    global _G
    S.build(); W, H = round((x1 - x0) * px) * ss, round((y1 - y0) * px) * ss; pw = (x1 - x0) / W; X, Y = np.meshgrid(x0 + (np.arange(W) + .5) * pw, y1 - (np.arange(H) + .5) * pw); X, Y = X.ravel(), Y.ravel()
    a = np.stack([X, Y, np.zeros_like(X)], 1); f = 90 / px; X = X + ((ns(a, 4. / f * .25, 1) - .5) * 2.4 + (ns(a, 17. / f * .25, 2) - .5) * 1.0) * wob / px; Y = Y + ((ns(a, 4. / f * .25, 3) - .5) * 2.4 + (ns(a, 17. / f * .25, 4) - .5) * 1.0) * wob / px      # an unsteady hand
    if top: o = np.stack([X, np.full_like(X, 30.), -Y], 1); D = np.broadcast_to(np.array([0, -1., 0]), o.shape).copy()
    else: q = np.stack([X, Y, np.full_like(X, zp)], 1); o = np.broadcast_to(np.array(cam, float), q.shape).copy(); D = q - o; D /= np.linalg.norm(D, axis=1)[:, None]
    n = len(X); _G = (S, o, D, None, ao, np.asarray(light, float), True); st = max(1, n // (jobs * 6)); parts = [(i, min(n, i + st)) for i in range(0, n, st)]
    if jobs > 1:
        with get_context('fork').Pool(jobs, _child) as p: r = p.map(_strip, parts, chunksize=1)
    else: r = [_strip(p) for p in parts]
    r = [x if len(x) == 9 else (*x, np.zeros(len(x[0]), np.float32)) for x in r]; O, sub, mat, t, Z, N, P, ln, A = [np.concatenate([x[i] for x in r]) for i in range(9)]
    if ao: from scipy.ndimage import gaussian_filter; g = (O >= 0).astype(np.float32).reshape(H, W); A = (gaussian_filter(A.reshape(H, W), 3 * ss) / np.maximum(gaussian_filter(g, 3 * ss), 1e-3)).ravel()
    C = _tones(mat, t, P, A, np.array(PAL, np.float32)); I = np.where(O < 0, -1, O * 64 + sub).reshape(H, W); own = np.array([p['own'] if p['own'] is not None else i for i, p in enumerate(S.p)] + [-1]); I = np.where(O < 0, -1, own[O] * 64 + sub).reshape(H, W)
    hard = np.array([not p['smooth'] for p in S.p] + [False])[O].reshape(H, W); R = _edges(I, hard, Z.reshape(H, W), N.reshape(H, W, 3), ln.reshape(H, W), line / pw, pw); K = _ink(R, int(np.ceil(R.max() + 1))) if R.max() > 0 else R
    al = np.maximum((O >= 0).reshape(H, W).astype(np.float32), K); C = C.reshape(H, W, 3); C[O.reshape(H, W) < 0] = ink; C = C * (1 - K[..., None]) + rgb(ink) * K[..., None]
    im = np.concatenate([C * al[..., None], al[..., None]], -1).reshape(H // ss, ss, W // ss, ss, 4).mean((1, 3)); im[..., :3] = np.where(im[..., 3:] > .002, im[..., :3] / np.maximum(im[..., 3:], .002), rgb(ink)); return im
def save(im, path, q=86, size=None):
    a = Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA' if im.shape[2] == 4 else 'RGB')
    if size: a = a.resize(size, Image.LANCZOS)
    a.save(path, quality=q, method=6, exact=True) if path.endswith('webp') else a.save(path); print(os.path.basename(path), a.size, os.path.getsize(path) // 1024, 'KB', flush=True)
