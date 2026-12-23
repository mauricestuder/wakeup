"""Clothes cut out of the body itself, and drawings on the skin. A piece is a smooth copy of a part of the body, a bit further out.
Its picture is painted by place in space: every dot of the picture knows where on the body it is, so seams and hems are sharp lines."""
import numpy as np
from PIL import Image

from human import NAMES

N = {n: i for i, n in enumerate(NAMES)}


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'f4')


def noise3(p, seed=0):
    """soft noise, about -1 to 1"""
    r = np.random.default_rng(seed)
    out = 0
    for k in range(7):
        d = r.normal(size=3)
        d /= np.linalg.norm(d)
        out = out + np.sin(p @ d * r.uniform(.7, 1.6) + r.uniform(0, 6.3) + 1.3 * np.sin(p @ r.normal(size=3) * .8))
    return out / 4


def drop(p, how):
    """keeps only the faces of an outfit between two heights (parts of the body height), or one side"""
    lo, hi = how.get('below', -9), how.get('above', 9)
    y = p['v'][:, 1]
    keep = [i for i, f in enumerate(p['f']) if lo <= y[f].mean() <= hi]
    p = dict(p)
    p['f'], p['u'] = [p['f'][i] for i in keep], [p['u'][i] for i in keep]
    return p


def smooth(v, f, k, fix=None):
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]], f[:, [3, 0]]])
    e = np.unique(np.sort(e, 1), axis=0)
    e = e[e[:, 0] != e[:, 1]]
    cnt = np.bincount(e.ravel(), minlength=len(v))[:, None]
    ok = cnt[:, 0] > 0
    v = v.copy()
    for _ in range(k):
        s = np.zeros_like(v)
        np.add.at(s, e[:, 0], v[e[:, 1]]), np.add.at(s, e[:, 1], v[e[:, 0]])
        v[ok] += .5 * (s[ok] / cnt[ok] - v[ok])
    return v


def vnormals(v, f):
    n = np.zeros_like(v)
    for a, b, c in ((0, 1, 2), (0, 2, 3)):
        q = np.cross(v[f[:, b]] - v[f[:, a]], v[f[:, c]] - v[f[:, a]])
        for i in (a, b, c):
            np.add.at(n, f[:, i], q)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def raster(uv, tri, val, size):
    """draws triangles into a picture of values, with a border so that seams never show"""
    img = np.zeros((size, size, val.shape[-1]), 'f4')
    hit = np.zeros((size, size), bool)
    P = np.stack([uv[..., 0] * size, (1 - uv[..., 1]) * size], -1)
    for t, x in zip(P[tri], val):
        x0, y0 = np.floor(t.min(0) - .5).astype(int).clip(0, size - 1)
        x1, y1 = np.ceil(t.max(0) + .5).astype(int).clip(0, size - 1)
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        a, b, c = t
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9:
            continue
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d
        w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        w0 = 1 - w1 - w2
        m = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02)
        ys, xs = np.nonzero(m)
        img[ys + y0, xs + x0] = w0[m][:, None] * x[0] + w1[m][:, None] * x[1] + w2[m][:, None] * x[2]
        hit[ys + y0, xs + x0] = True
    for _ in range(6):
        for ax, st in ((0, 1), (0, -1), (1, 1), (1, -1)):
            r, h = np.roll(img, st, ax), np.roll(hit, st, ax)
            q = h & ~hit
            img[q] = r[q]
            hit = hit | q
    return img, hit


class Place:
    """where every point is on the body: along the arms and legs, and the skeleton's points"""

    def __init__(s, h):
        s.B, s.tips = h.bones()
        s.H = h.height

    def along(s, p, a, b):
        a, b = s.B[a] if isinstance(a, str) else a, s.B[b] if isinstance(b, str) else b
        d = b - a
        L = np.linalg.norm(d)
        t = (p - a) @ (d / L)
        q = p - a - np.outer(t, d / L)
        return t, np.linalg.norm(q, axis=1), q, L


def fabric(p, col, seed=1, k=.10):
    """cloth: soft folds and a fine weave"""
    c = np.broadcast_to(col, p.shape).astype('f4')
    f = 1 + k * noise3(p * np.array([34, 11, 34]), seed) + .04 * noise3(p * 260, seed + 5)
    return c * f[:, None]


def make(id, h, body, o):
    P, v, f, u, w = Place(h), body['v'], body['f'], body['u'], body['w']
    B, S = P.B, o.get('size', 1024 if id in ('pants', 'jacket', 'tank') else 512)
    col, trim = rgb(o.get('color', '#ffffff')), rgb(o.get('trim', '#ffffff'))
    legs = sum(w[:, N[n + s]] for n in ('leg', 'shin') for s in 'LR')
    torso = w[:, N['hips']] + w[:, N['spine']] + w[:, N['chest']] + .8 * (w[:, N['clavL']] + w[:, N['clavR']]) + w[:, N['neck']]
    waist = B['hips'][1] + o.get('waist', .085)
    knee, ankle, crotch = B['shinL'][1], B['footL'][1], B['legL'][1] - .09
    side = np.sign(v[:, 0])
    d, sm, rough, alpha = .004, 3, .9, None
    hidden = np.zeros(len(v), bool)

    if id in ('shorts', 'pants'):
        end = knee + (crotch - knee) * o.get('len', .25) if id == 'shorts' else ankle + o.get('end', .035)
        sel = (v[:, 1] > end - .05) & (v[:, 1] < waist + .05) & (legs + w[:, N['hips']] + w[:, N['spine']] > .5)
        t = ((waist - v[:, 1]) / (waist - end)).clip(0, 1.1)
        lo = o.get('loose', .035)
        d = .007 + o.get('out', 0) + lo * np.minimum(1, t * 1.8) ** 1.2 * (1 + .25 * noise3(v * np.array([22, 9, 22]), 3))
        sm = 14
        hidden = sel & (v[:, 1] > end + .04) & (v[:, 1] < waist - .03)

        def paint(p):
            c = fabric(p, col, 2, .07 if id == 'shorts' else .1)
            y = p[:, 1]
            at = [ankle, knee, B['legL'][1]]
            dz = p[:, 2] - np.interp(y, at, [B[b][2] for b in ('footL', 'shinL', 'legL')])
            dx = np.abs(p[:, 0]) - np.interp(y, at, [B[b][0] for b in ('footL', 'shinL', 'legL')])
            sd = np.abs(np.arctan2(dz, dx)) < o.get('stripe', 0) * 11
            c[sd] = fabric(p[sd], trim, 4)
            if o.get('band', 1):
                b = y > waist - .045
                c[b] = fabric(p[b], rgb(o.get('bandc', o.get('trim', '#ffffff'))), 4, .03) * (.86 + .14 * np.sin(y[b] * 900))[:, None]
            e = (y < end + .022) & (y > end + .018)
            c[e] *= .7
            return c, (y > end) & (y < waist)
    elif id == 'tank':
        low, sh = waist - .02 + o.get('crop', 0), B['armL']
        sel = (torso + legs + .9 * (w[:, N['armL']] + w[:, N['armR']]) > .55) & (v[:, 1] > low - .05) & (v[:, 1] < B['neck'][1] + .07) & (np.abs(v[:, 0]) < sh[0] + .07) & (w[:, N['foreL']] + w[:, N['foreR']] < .05)
        d = .006 + o.get('loose', .008) * ((B['chest'][1] + .1 - v[:, 1]) / .3).clip(0, 1)
        sm = o.get('soft', 5)
        hidden = (torso > .97) & (v[:, 1] > low + .03) & (v[:, 1] < B['chest'][1] + .12) & (np.abs(v[:, 0]) < sh[0] * .7)

        def paint(p):
            c = fabric(p, col, 3)
            x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
            ny = B['clavL'][1] - o.get('neck', .035) + .0 * z
            front = z > B['neck'][2] - .02
            nr = np.where(front, o.get('wide', .085), .08)                                    # neck hole
            cut = ((x / nr) ** 2 + (np.maximum(0, (B['neck'][1] + .05 - y)) / np.where(front, B['neck'][1] + .05 - ny, .1)) ** 2) < 1
            a = sh[0] * o.get('strap', .74)                                                # arm holes
            ay = sh[1] - .13
            edge = a + ((ay + .05 - y) / .1).clip(0, 1) ** 2 * .2
            ok = ~cut & (x < edge) & (y > low)
            q = np.abs(((x / nr) ** 2 + (np.maximum(0, (B['neck'][1] + .05 - y)) / np.where(front, B['neck'][1] + .05 - ny, .1)) ** 2) ** .5 - 1) * .09
            t = (q < .009) | (np.abs(x - edge) < .009) | (y < low + .012)
            c[t] = fabric(p[t], trim, 5, .04)
            if o.get('mark'):                                                              # a number on the chest and the back
                draw_mark(c, p, o['mark'], trim, B['chest'][1] + .07)
            return c, ok
    elif id == 'belt':
        y0 = B['hips'][1] + o.get('up', .06)
        sel = (np.abs(v[:, 1] - y0) < .09) & (torso + legs > .8)
        d, sm = o.get('out', .03), 10

        def paint(p):
            return fabric(p, col, 6, .05) * (1 - .25 * (np.abs(np.abs(p[:, 1] - y0) - .008) < .0016))[:, None], np.abs(p[:, 1] - y0) < .024
    elif id == 'wraps':
        sel, T, far = np.zeros(len(v), bool), np.zeros(len(v)), .0
        for s in 'LR':
            t, r, q, L = P.along(v, 'hand' + s, 'fing1' + s)
            sel |= (w[:, [N[n + s] for n in ('twist', 'fore', 'hand', 'fing1', 'thumb1', 'thumb2')]].sum(1) > .5) & (t > -o.get('up', .11) - .03) & (t < L + .04)
        d, sm, rough = .0035, 2, .95

        def paint(p):
            c, ok = np.zeros_like(p), np.zeros(len(p), bool)
            for s in 'LR':
                m = p[:, 0] * (1 if s == 'L' else -1) > 0
                t, r, q, L = P.along(p[m], 'hand' + s, 'fing1' + s)
                a = np.arctan2(q[:, 1], q[:, 2])
                z = (t + .012 * np.sin(a)) / .021
                fr = z - np.floor(z)
                k = fabric(p[m], col, 8, .06) * (.72 + .28 * np.minimum(1, fr * 5))[:, None] * (1 - .12 * (fr > .93))[:, None]
                cuff = (t < -.07) & (t > -.095)
                k[cuff] = fabric(p[m][cuff], trim, 8, .05)
                c[m], ok[m] = k, (t > -o.get('up', .11)) & (t < L + .008)
            return c, ok
    elif id == 'socks':                          # ankle supports
        sel = (sum(w[:, N[n + s]] for n in ('shin', 'foot', 'toe') for s in 'LR') > .5) & (v[:, 1] < ankle + o.get('up', .12) + .04)
        d, sm = .003, 2

        def paint(p):
            y = p[:, 1]
            c = fabric(p, col, 9, .05) * (.93 + .07 * np.sin(y * 1400))[:, None]
            z = p[:, 2] - B['footL'][2]
            heel = (z < -.035) & (y < ankle - .01)
            return c, (y < ankle + o.get('up', .12)) & (z < .085) & (~heel if o.get('open', 1) else True)
    else:
        raise KeyError(id)
    keep = sel[f].all(1)
    f, u = f[keep], u[keep]
    q = smooth(v, f, sm)
    n = vnormals(q, f)
    d = np.broadcast_to(d, len(v)).copy()
    q = q + n * d[:, None]
    # never inside of the body: what smoothing pulled in goes out again
    nb = vnormals(v, body['f'])
    gap = ((q - v) * nb).sum(1)
    need = np.minimum(d, .006)
    q += nb * (np.maximum(0, need - gap) * (~hidden if id == 'tank' else 1))[:, None]
    if id == 'tank':
        q = q + n * .004 * hidden[:, None]
    if id in ('shorts', 'pants'):                # the two legs do not go through each other
        low = v[:, 1] < crotch
        q[low, 0] = np.where(side[low] > 0, np.maximum(q[low, 0], .004), np.minimum(q[low, 0], -.004))
    tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]).astype(int)
    tu = np.concatenate([u[:, [0, 1, 2]], u[:, [0, 2, 3]]]).astype(int)
    img, hit = raster(body['uv'], tu, v[tri].astype('f4'), S)
    out = np.zeros((S, S, 4), 'u1')
    c, ok = paint(img[hit].astype('f8'))
    out[hit] = np.concatenate([c.clip(0, 255), ok[:, None] * 255.], 1).astype('u1')
    # the colour goes on behind the cut, so that no dark line shows there
    part = dict(v=q, f=f, u=u, uv=body['uv'], w=w, hide=set(np.flatnonzero(hidden).tolist()))
    return [(id, part, dict(map=Image.fromarray(out, 'RGBA'), rough=rough, double=True, alpha='mask'))]


def draw_mark(c, p, text, col, y):
    from PIL import ImageDraw, ImageFont
    im = Image.new('L', (256, 256))
    ft = ImageFont.load_default(200)
    ImageDraw.Draw(im).text((128, 128), text, 255, ft, 'mm')
    a = np.asarray(im)
    s = .2
    for back in (0, 1):
        x = p[:, 0] * (-1 if back else 1)
        ix, iy = ((x / s + .5) * 256).astype(int), ((y - p[:, 1]) / s * 256 + 128).astype(int)
        m = (ix >= 0) & (ix < 256) & (iy >= 0) & (iy < 256) & ((p[:, 2] < 0) if back else (p[:, 2] > 0))
        m[m] = a[iy[m], ix[m]] > 128
        c[m] = col


def ink(im, body, h, what):
    """stubble, tattoos and scars on the skin"""
    if not what:
        return im
    S, P = im.size[0], Place(h)
    B = P.B
    f, u = body['f'], body['u']
    tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]).astype(int)
    tu = np.concatenate([u[:, [0, 1, 2]], u[:, [0, 2, 3]]]).astype(int)
    img, hit = raster(body['uv'], tu, body['v'][tri].astype('f4'), S)
    a = np.asarray(im).astype('f4').copy()
    p, c = img[hit].astype('f8'), a[hit][:, :3]
    r = np.random.default_rng(4)
    for kind, o in what:
        if kind == 'stubble':
            hd = B['head']
            y, z, x = p[:, 1] - hd[1], p[:, 2] - hd[2], np.abs(p[:, 0])
            jaw = 1 / (1 + np.exp((y - (.022 + .55 * (x - .03).clip(0))) / .006)) * (1 / (1 + np.exp((-.07 - y) / .012))) * (z > -.012)
            lip = np.exp(-(((x) / .03) ** 4 + ((y - .03) / .012) ** 4)) * (z > .05)
            mouth = np.exp(-((x / .027) ** 4 + ((y - .008) / .011) ** 4))
            k = np.maximum(jaw, lip) * (1 - mouth) * o.get('k', .5) * (.88 + .24 * r.random(len(p)))
            c += (rgb(o.get('color', '#241a14')) - c) * k.clip(0, 1)[:, None]
        elif kind == 'bands':                    # tattoo: bands and points around an arm
            s = o.get('arm', 'L')
            a0, b0 = o.get('at', ['arm', 'fore'])
            t, _, q, L = P.along(p, a0 + s, b0 + s)
            m = (p[:, 0] * (1 if s == 'L' else -1) > B['arm' + s][0] * (1 if s == 'L' else -1) * .92) & (t > o['from'] * L) & (t < o['to'] * L)
            e = np.array([0, 1, 0]) - 0
            ang = np.arctan2(q[:, 2], q[:, 1])
            zig = np.abs(((ang * 5 / np.pi) % 1) - .5) * .05
            ph = ((t + zig) / .034) % 1
            line = (ph < .42) | ((ph > .55) & (ph < .62)) | ((ph > .75) & (((ang * 10 / np.pi) % 1) < .5))
            k = (m & line) * .78
            c += (rgb(o.get('color', '#1c2630')) - c) * k[:, None]
        elif kind == 'scar':
            q = p - (B['head'] + np.array(o['at']))
            d = np.abs(q[:, 0] * .8 + q[:, 1] * .35)
            k = np.exp(-(d / .0016) ** 2) * (np.abs(q[:, 1]) < o.get('len', .02)) * (p[:, 2] > B['head'][2]) * .55
            c += (np.array([232, 170, 150]) - c) * k[:, None]
    a[hit, :3] = c
    return Image.fromarray(a.clip(0, 255).astype('u1'), im.mode)


def pieces(p):
    """which connected piece every face of an outfit belongs to"""
    r = list(range(len(p['v'])))

    def top(i):
        while r[i] != i:
            r[i] = r[r[i]]
            i = r[i]
        return i
    for f in p['f']:
        for q in f[1:]:
            r[top(int(q))] = top(int(f[0]))
    return np.array([top(int(f[0])) for f in p['f']])


def dye_belt(im, p, h, col):
    """the pieces of a robe around the waist get their own colour"""
    c = pieces(p)
    y = np.array([p['v'][f][:, 1].mean() for f in p['f']])
    y0 = h.bones()[0]['hips'][1]
    belt = {k for k in set(c.tolist()) if np.ptp(y[c == k]) < .5 and abs(y[c == k].max() - y0 - .1) < .16}
    F = [(u[0], u[k], u[k + 1]) for i, u in enumerate(p['u']) if c[i] in belt for k in range(1, len(u) - 1)]
    if not F:
        return im
    _, hit = raster(p['uv'], np.array(F, int), np.ones((len(F), 3, 1), 'f4'), im.size[0])
    a = np.asarray(im).astype('f4').copy()
    lum = a[..., :3].mean(-1)
    a[hit, :3] = (lum[hit] / max(1, lum[hit].mean()))[:, None] * rgb(col)
    return Image.fromarray(a.clip(0, 255).astype('u1'), im.mode)


def widen(p, h, k, below):
    """makes the lower part of a jacket wider, so that trousers fit under it"""
    y0 = h.bones()[0]['hips'][1] + below
    v = p['v'].copy()
    t = ((y0 - v[:, 1]) / .12).clip(0, 1) * (np.abs(v[:, 0]) < .3)
    c = np.array([0, 0, h.bones()[0]['hips'][2] + .05])
    d = (v - c) * (1, 0, 1)
    v += d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6) * (k * t)[:, None]
    return dict(p, v=v)
