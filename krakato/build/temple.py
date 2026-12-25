"""The temple at dusk: sky, temple halls, gate, cherry trees, curtain fence, stone lions and the paved court, drawn like the fighters. python build/temple.py [sky|back|tree|front|lion|floor ...]"""
import sys
from drawn import *
from ring import CAM, OUT, drape
from crowd import signpic
A = np.array; pi = np.pi
for n, l, d, m, h, f in [('verm', '#cf4f2c', '#54242c', '#8a332c', '#f0854a', (4., 4., 4.)), ('roof', '#4c6f78', '#1f2c3e', '#34505e', '#8fb0a8', (3., 3., 3.)), ('wall', '#ecd9ae', '#8d7a78', '#c4a988', '#faeec8', (2., 2., 2.)), ('timber', '#8a5638', '#35222a', '#5d3a30', '#c08a54', (3., 20., 3.)), ('lit', '#ffd873', '#d8803a', '#f3ae4c', '#fff3b8', (3., 3., 3.)), ('gilt', '#e8b23f', '#74482a', '#b67c2e', '#ffe59a', (9., 9., 9.)),
    ('stone', '#b9ab9c', '#514f5e', '#82797c', '#dccfb6', (5., 5., 5.)), ('moss', '#8b9a58', '#3d4c4c', '#647650', '#b5c070', (7., 7., 7.)), ('slab', '#cbb79c', '#6d6470', '#a59488', '#e4d2b2', (1.6, 1.6, 1.6)), ('slab2', '#bfa893', '#665c6c', '#988580', '#dcc6a8', (1.6, 1.6, 1.6)), ('slab3', '#d6c19f', '#756a72', '#b09e8c', '#ecdcb8', (1.6, 1.6, 1.6)),
    ('bloss', '#f3b7b0', '#8a4f74', '#d0808f', '#fde0d0', (5., 5., 5.)), ('bark', '#7a5148', '#2c2230', '#50363a', '#a87a5c', (7., 2., 7.)), ('pine', '#4c7a62', '#1f3040', '#315450', '#7ba070', (3., 3., 3.)), ('mt1', '#8b6a84', '#463c5c', '#665274', '#c08c88', (.35, .35, .35)), ('mt2', '#6d6480', '#333650', '#504e6c', '#a07c88', (.5, .5, .5)), ('hill', '#54706e', '#26364a', '#3c5460', '#86966e', (.6, .6, .6)),
    ('sk1', '#f7c06a', '#f7c06a', '#f7c06a', '#f7c06a', (1, 1, 1)), ('sk2', '#f2a25a', '#f2a25a', '#f2a25a', '#f2a25a', (1, 1, 1)), ('sk3', '#e0805a', '#e0805a', '#e0805a', '#e0805a', (1, 1, 1)), ('sk4', '#b96270', '#b96270', '#b96270', '#b96270', (1, 1, 1)), ('sk5', '#83527a', '#83527a', '#83527a', '#83527a', (1, 1, 1)), ('sun', '#fff0b8', '#fff0b8', '#fff0b8', '#fff0b8', (1, 1, 1)), ('cloud', '#ffdca0', '#b8607a', '#f0a070', '#fff4cc', (.35, .5, .35)),
    ('clothN', '#3f5f80', '#1f2b42', '#304864', '#6c94ac', (4., 3., 4.)), ('clothC', '#f0e2c2', '#8f8286', '#c9b69c', '#fff6dc', (4., 3., 4.)), ('clothR', '#c9482e', '#4d2230', '#82302e', '#ee7c4c', (4., 3., 4.)), ('bamboo', '#c9b458', '#5a4a38', '#94803e', '#ecdc90', (9., 3., 9.)), ('blk', '#38343e', '#17151b', '#25222b', '#625c68', (4., 4., 4.))]: pal(n, l, d, m, h, n=f, amp=.09, hk=.96)

def ridge(w, H, seed, z, y0, amp, rough=1., n=420):       # mountains and hills: a crumpled sheet of paper
    x = np.linspace(-w / 2, w / 2, n); q = np.stack([x, 0 * x, 0 * x], 1); top = H * (.30 + .95 * ns(q, .11 * rough, seed) ** 1.5 + .22 * (ns(q, .5 * rough, seed + 3) - .5) + .10 * (ns(q, 1.6 * rough, seed + 5) - .5)); t = np.linspace(0, 1, 90); X, V = np.meshgrid(x, t); Y = y0 + V * top[None]; p = np.stack([X.ravel(), Y.ravel(), 0 * X.ravel()], 1)
    Z = ((1 - np.abs(2 * ns(p, (.42 * rough, .20 * rough, 1), seed + 7) - 1)) * amp + (1 - np.abs(2 * ns(p, (1.1 * rough, .55 * rough, 1), seed + 9) - 1)) * amp * .42).reshape(X.shape) + (1 - V) * amp * 2.2 + z; i = np.arange(X.size).reshape(X.shape); f = np.concatenate([np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, :-1]], -1).reshape(-1, 3), np.stack([i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 3)]); m = trimesh.Trimesh(np.stack([X, Y, Z], -1).reshape(-1, 3), f, process=False); m.vertex_normals; return m
def pine(h, seed):
    R = np.random.default_rng(seed); q = [cyl((0, -.3, 0), (0, h * .3, 0), h * .035)]; k = 6
    for i in range(k):
        r = h * .23 * (1 - i / (k + .6)) * R.uniform(.9, 1.1); y = h * (.16 + i * .135); m = lathe([(r * .30, .02), (r, 0), (r * .52, h * .11), (0, h * .24)], 22); v = m.vertices; a = np.arctan2(v[:, 2], v[:, 0]); e = np.hypot(v[:, 0], v[:, 2]) > r * .9; v[e, 1] -= h * .05 * np.abs(np.sin(a[e] * 5 + i)); m.vertices = v + A([0, y, 0]); q.append(m)
    return q[0], join(*q[1:])
def sky():
    S = Scene(); W = 60
    def bands(p, n):
        y = p[:, 1] + (ns(p, (.10, .5, 1), 3) - .5) * 1.5 + (ns(p, (.5, 1.6, 1), 7) - .5) * .4; d = np.hypot(p[:, 0] - 3.2, (p[:, 1] - 3.4)); m = np.select([y > 11.0, y > 8.4, y > 5.9, y > 3.6], [M('sk5'), M('sk4'), M('sk3'), M('sk2')], M('sk1')).astype(np.int16); g = d < 5.2 + (ns(p, .8, 5) - .5) * .5; m[g & (m == M('sk3'))] = M('sk2'); g2 = d < 3.7 + (ns(p, .9, 6) - .5) * .4; m[g2] = M('sk1'); s = np.zeros(len(p), np.int32); u = d < 2.35; m[u] = M('sun'); s[u] = 1; return m, s
    S.add(box(0, 5, -46, W * 1.3, 40, .1), 'sk1', None, bands, False, .7)
    R = np.random.default_rng(12)
    for x, y, s in [(-14, 7.6, 1.5), (-6.5, 9.6, 1.0), (9.5, 7.2, 1.3), (17, 9.2, 1.7), (-20, 4.9, 1.1), (3.0, 10.8, .8), (13.5, 4.7, .8), (-9.8, 5.3, .7)]:
        q = [((x + i * .95 * s + R.uniform(-.2, .2), y + R.uniform(0, .25) * s + .55 * s * np.exp(-(i / 1.7) ** 2), -43), None, s * (.72 - abs(i) * .10) * R.uniform(.85, 1.1), None, (1.15, .85, .6)) for i in range(-4, 5)] + [((x - 4.6 * s, y - .22 * s, -43), (x + 4.8 * s, y - .22 * s, -43), s * .30, None, (1, .62, .8))]; S.add(soft(q, h=.085 * s, k=.10 * s), 'cloud', None, None, True, .9)
    S.add(ridge(W, 10.5, 4, -40, -3, 1.1), 'mt1', None, None, True, 1.); S.add(ridge(W, 6.4, 17, -35, -3, .9, 1.4), 'mt2', None, None, True, 1.); S.add(ridge(W, 4.2, 31, -30, -3, .6, 1.8), 'hill', None, None, True, 1.)
    for i in range(34): x = -19 + i * 1.18 + R.uniform(-.3, .3); h = R.uniform(2.6, 4.4); a, b = pine(h, i); t = T(x, -.6 + R.uniform(-.2, .3), -26 + R.uniform(-1, 1)); S.add(a, 'bark', t, None, True, .8); S.add(b, 'pine', t, None, False, .8, own=500 + i)
    return draw(S, -24, 24, -2.2, 12, 78, zp=-40, cam=CAM, line=.05, ao=.8)

def roof(S, x, y, z, wr, we, h, d, N, tf=None, lift=.42, c='roof'):   # tiles in rows, the corners bend up. wr: half width at the top, we: at the eaves
    tf = np.eye(4) if tf is None else tf; nu, nv = 260, 40; U, V = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); X = x + U * (wr + (we - wr) * V ** .85); Y = y - h * (V ** .72) + lift * np.abs(U) ** 5 * V ** 2; Z = z + d * V ** 1.05 + .05 * np.abs(np.sin(U * N * pi / 2)); i = np.arange(U.size).reshape(U.shape); f = np.concatenate([np.stack([i[:-1, :-1], i[1:, :-1], i[:-1, 1:]], -1).reshape(-1, 3), np.stack([i[:-1, 1:], i[1:, :-1], i[1:, 1:]], -1).reshape(-1, 3)]); g = trimesh.Trimesh(np.stack([X, Y, Z], -1).reshape(-1, 3), f, process=False); g.vertex_normals
    def tiles(p, n): v = np.clip((p[:, 2] - z) / d, 0, 1) ** (1 / 1.05); u = (p[:, 0] - x) / (wr + (we - wr) * v ** .85); a = np.floor((u + 1) * N / 2 * 1.0).astype(int); b = np.floor(v * 7 + (a % 2) * .5).astype(int); return np.full(len(p), M(c), np.int16), (a * 7 + b * 3) % 59, np.where((np.sin(a * 12.9 + b * 78.2) * 43758.5) % 1 > .86, -.10, 0)
    S.add(g, c, tf, tiles, True, .62)
    e = lambda u, o=0: (x + u * we, y - h + lift * abs(u) ** 5 + o, z + d + .02); us = np.linspace(-1, 1, 60); S.add(tube([e(u, -.05) for u in us], .055, 8), 'verm', tf, None, True, .9); S.add(join(*[cyl(A(e(-1 + 2 * (k + .5) / N, .015)) - A((0, 0, .03)), A(e(-1 + 2 * (k + .5) / N, .015)) + A((0, 0, .05)), .052, n=12) for k in range(N)]), 'gilt', tf, None, False, .7)
    for q in (-1, 1): S.add(tube([(x + q * (wr + (we - wr) * v ** .85), y - h * v ** .72 + lift * v ** 2 + .05, z + d * v ** 1.05 + .02) for v in np.linspace(0, 1, 16)], np.linspace(.09, .12, 16), 10), c, tf, None, True); a = A(e(q)); S.add(tube([a + A((0, .05, 0)), a + A((q * .14, .12, .02)), a + A((q * .22, .28, .02))], (.10, .075, .02), 8), 'gilt', tf, None, True)
    S.add(box(x, y + .06, z, wr * 2 + .2, .26, .24), c, tf, lambda p, n: (np.full(len(p), M(c), np.int16), (np.abs(p[:, 1] - y - .06) < .045).astype(np.int32)))
    for q in (-1, 1): S.add(soft([((x + q * (wr + .08), y + .05, z), (x + q * (wr + .16), y + .32, z), .13, .07), ((x + q * (wr + .16), y + .32, z), (x + q * (wr + .02), y + .46, z), .07, .02)], h=.02), 'gilt', tf, None, True)
def shoji(w, h, nx, ny):
    def f(p, n): u, v = p[:, 0] / w + .5, p[:, 1] / h + .5; b = (np.abs((u * nx) % 1 - .5) > .5 - .045 * nx / w * .55) | (np.abs((v * ny) % 1 - .5) > .5 - .045 * ny / h * .55); return np.where(b, M('timber'), M('lit')).astype(np.int16), b.astype(np.int32), np.where(b, 0, .30)
    return f
def lantern(S, x, y, z, r=.2, c='clothR', word=None):
    S.add(cyl((x, y + r * 1.3, z), (x, y + r * 2.1, z), .012, n=6), 'blk', None, None, True, .7); f = signpic(word, r * 1.5, r * 1.3, 'blk') if word else None
    def p_(p, n):
        m = np.full(len(p), M(c), np.int16); s = np.zeros(len(p), np.int32); e = np.abs(p[:, 1]) > r * 1.18; m[e] = M('blk'); s[e] = 1; g = ~e & (np.abs(np.sin(p[:, 1] / r * 7)) < .10); m[g] = M('verm' if c == 'clothR' else 'gilt')
        if f: q = f(p, np.tile([0, 0, 1.], (len(p), 1))); k = (q[1] > 0) & (p[:, 2] > 0); m[k] = M('blk')
        return m, s, np.full(len(p), .16)
    S.add(lathe([(r * .55, r * 1.32), (r * .6, r * 1.18), (r * .9, r * .8), (r, 0), (r * .9, -r * .8), (r * .6, -r * 1.18), (r * .55, -r * 1.32), (0, -r * 1.32)], 32), c, T(x, y, z), p_, True, .9)
def house(S, x, z, w):                                    # one hall: veranda, red pillars, glowing paper doors, big roof
    S.add(box(x, .45, z + .9, w * 2 + 1.2, .9, 3.2), 'stone', None, lambda p, n: (np.full(len(p), M('stone'), np.int16), ((np.floor(p[:, 1] / .3)).astype(int) * 7 + np.floor(p[:, 0] / .7 + (np.floor(p[:, 1] / .3) % 2) * .5).astype(int)) % 60), False, .6); S.add(box(x, .95, z + 1.0, w * 2 + 1.5, .12, 3.4), 'timber'); S.add(box(x, 2.0, z, w * 2, 2.2, .3), 'wall')
    n = max(3, round(w * 2 / 1.25)); b = w * 2 / n
    for i in range(n): S.add(box(0, 0, 0, b - .26, 1.42, .08), 'lit', T(x - w + (i + .5) * b, 1.75, z + .17), shoji(b - .26, 1.42, 4, 5), False, .8)
    for i in range(n + 1): X = x - w + i * b; S.add(cyl((X, 1, z + .9), (X, 3.02, z + .9), .115, n=18), 'verm', None, None, True); S.add(cyl((X, 1, z + .9), (X, 1.16, z + .9), .14, n=18), 'gilt', None, None, True); S.add(box(X, 2.98, z + .9, .52, .11, .36), 'verm'); S.add(box(X, 3.09, z + .9, .82, .10, .36), 'gilt')
    S.add(box(x, 2.78, z + .9, w * 2 + .5, .20, .16), 'verm'); S.add(box(x, 3.2, z + .9, w * 2 + .9, .14, .2), 'verm'); S.add(join(*[box(X, 3.33, z + 1.35, .07, .08, 1.1) for X in np.arange(x - w - .5, x + w + .55, .2)]), 'wall', None, None, False, .6)
    for y in (1.35, 1.62): S.add(box(x, y, z + 2.45, w * 2 + 1.3, .06, .06), 'verm')
    S.add(join(*[box(X, 1.38, z + 2.45, .08, .62, .08) for X in np.arange(x - w - .6, x + w + .7, .62)]), 'verm')
    roof(S, x, 5.35, z + .4, w * .62, w + 1.25, 1.95, 1.75, round(w * 9)); g = extrude([(-w * .62, 0), (w * .62, 0), (0, 0.02)], .05) if 0 else None
    for i in range(n): lantern(S, x - w + (i + .5) * b, 2.72, z + 1.35, .17, 'clothR' if i % 2 else 'lit')
def torii(S, x, z, w, h):
    for q in (-1, 1): S.add(cyl((x + q * w * 1.05, 0, z), (x + q * w * .94, h * .95, z), .21, .18, 26), 'verm', None, None, True); S.add(cyl((x + q * w * 1.055, 0, z), (x + q * w * 1.03, .52, z), .245, .24, 26), 'blk', None, None, True)
    u = np.linspace(-1, 1, 30); L = w * 1.52
    for (y, t, dz, c) in ((h, .24, .56, 'verm'), (h + .20, .15, .72, 'blk')): c_ = lambda a: .24 * np.abs(a) ** 2.6; k = 1.0 if c == 'verm' else 1.05; S.add(extrude([(x + a * L * k, y + c_(a) - t / 2) for a in u] + [(x + a * L * k * 1.015, y + c_(a) + t / 2) for a in u[::-1]], dz, z - dz / 2), c)
    S.add(box(x, h * .76, z, w * 2.42, .24, .20), 'verm'); f = signpic('KRAKATO', .86, .40, 'gilt'); S.add(box(x, h * .885, z + .16, 1.06, .56, .08), 'gilt'); S.add(box(0, 0, 0, .90, .42, .05), 'blk', T(x, h * .885, z + .20), lambda p, n: (lambda q: (np.where(q[1] > 0, M('gilt'), M('blk')).astype(np.int16), q[1]))(f(p, n)))
    # the thick rope with paper zigzags
    s = np.linspace(0, 1, 60); P = np.stack([x - w * .93 + s * w * 1.86, h * .70 - .34 * np.sin(s * pi), 0 * s + z + .12], 1); S.add(tube(P, .05 + .055 * np.sin(s * pi), 12), 'bamboo', None, lambda p, n: (np.full(len(p), M('bamboo'), np.int16), (np.floor((p[:, 0] * 5.2 + p[:, 1] * 3.0 + p[:, 2] * 3)).astype(int)) % 50), True, .8)
    for t in (.17, .39, .61, .83): a = P[int(t * 59)]; S.add(extrude([(0, 0), (.10, 0), (.10, -.14), (.20, -.14), (.20, -.30), (.30, -.30), (.30, -.50), (.16, -.50), (.16, -.38), (.06, -.38), (.06, -.22), (0, -.22)], .02), 'clothC', T(a[0] - .12, a[1] - .04, a[2] + .06, 0, 0, .1), None, False, .9)
def toro(S, x, z, s=1.):                                  # a stone lantern with light
    t = T(x, 0, z, s=s); o = lambda m, c='stone', p=None, k=.0: S.add(m, c, t, p, False, .9, shade=k); o(lathe([(0, 0), (.42, 0), (.42, .16), (.30, .22), (.16, .30), (.13, .95), (.20, 1.02), (.34, 1.12), (.36, 1.22), (0, 1.22)], 6, turn=.5)); o(lathe([(0, 1.22), (.24, 1.22), (.24, 1.60), (0, 1.60)], 6, turn=.5), 'stone', lambda p, n: (np.where((np.abs(p[:, 1] - 1.41) < .12) & (np.abs(p[:, 0]) < .12) & (p[:, 2] > 0), M('lit'), M('stone')).astype(np.int16), ((np.abs(p[:, 1] - 1.41) < .12) & (np.abs(p[:, 0]) < .12) & (p[:, 2] > 0)).astype(np.int32), np.where((np.abs(p[:, 1] - 1.41) < .12) & (np.abs(p[:, 0]) < .12), .4, 0)))
    o(lathe([(0, 1.58), (.52, 1.62), (.54, 1.70), (.30, 1.84), (.12, 1.98), (0, 2.0)], 6, turn=.5), 'moss'); o(lathe([(0, 1.98), (.10, 2.0), (.12, 2.08), (.06, 2.18), (0, 2.26)], 12))
def back():
    S = Scene(); house(S, -8.3, -15.4, 3.7); house(S, 8.3, -15.4, 3.7); torii(S, .2, -12.6, 2.35, 4.15)
    for i in range(9): S.add(box(.2, .10 + i * .17, -14.6 - i * .42, 5.2, .2, .5), 'stone', None, lambda p, n: (np.full(len(p), M('stone'), np.int16), np.floor(p[:, 0] / .9 + 40).astype(int) % 60), False, .8)
    for q in (-1, 1): toro(S, .2 + q * 3.25, -12.0, 1.25)
    # a small pagoda looks over the left roof
    for i in range(4): y = 3.0 + i * 1.35; k = 1 - i * .13; S.add(box(-3.6, y - .35, -23, 2.3 * k, 1.0, 1.6), 'wall', None, lambda p, n, k=k: (np.where(np.abs(np.abs(p[:, 0] + 3.6) - .55 * k) < .30 * k, M('lit'), np.where(np.abs(np.sin((p[:, 0] + 3.6) * pi / (1.15 * k))) < .10, M('verm'), M('wall'))).astype(np.int16), (np.abs(np.abs(p[:, 0] + 3.6) - .55 * k) < .30 * k).astype(np.int32)), False, 1.2); roof(S, -3.6, y + .95, -23, .75 * k, 2.1 * k, .72, 1.2, 14, lift=.30)
    S.add(cyl((-3.6, 8.0, -23), (-3.6, 9.6, -23), .06, .02), 'gilt', None, None, True); S.add(join(*[lathe([(.05, -.04), (.20 - i * .02, 0), (.05, .04)], 16).apply_translation((-3.6, 8.35 + i * .20, -23)) for i in range(5)]), 'gilt', None, None, True)
    # strings of paper lanterns between the halls
    for a, b, y0, n in ((-4.9, 5.2, 3.75, 9),):
        t = np.linspace(0, 1, 50); S.add(tube([(a + (b - a) * u, y0 - .75 * np.sin(u * pi) * 1.0 + .0, -11.6) for u in t], .014, 6), 'blk', None, None, True, .8)
        for i in range(n): u = (i + .5) / n; lantern(S, a + (b - a) * u, y0 - .75 * np.sin(u * pi) - .36, -11.6, .16, 'lit' if i % 2 else 'clothR')
    S.add(box(0, -.3, -13, 60, .6, 14), 'slab', None, None, False, .5); return draw(S, -12.4, 12.4, -.4, 7.9, 160, zp=-13, cam=CAM, line=.0165, ao=.45)
def tree():                                               # a cherry tree, the blossoms are clusters of balls with single flowers on them
    S = Scene(); R = np.random.default_rng(8); S.add(soft([((-.55, -.2, 0), (-.40, 1.0, 0), .30, .21), ((-.40, 1.0, 0), (.05, 1.9, .05), .21, .15), ((.05, 1.9, .05), (.95, 2.55, .1), .14, .07), ((-.40, 1.05, 0), (-.95, 2.1, -.05), .15, .09), ((-.95, 2.1, -.05), (-1.1, 3.0, 0), .09, .05), ((.05, 1.9, .05), (.10, 2.9, 0), .11, .05), ((-.62, -.2, .1), (-1.0, -.28, .25), .16, .06), ((-.45, -.2, .1), (0, -.28, .3), .16, .06)], h=.022, k=.05, fold=(.045, 4.5)), 'bark', None, None, True)
    for i, (x, y, z, r) in enumerate([(-1.5, 3.0, -.3, .62), (-.6, 3.45, -.4, .75), (.45, 3.25, -.35, .72), (1.35, 2.95, -.2, .58), (-1.95, 2.55, .1, .42), (-1.05, 2.75, .25, .50), (.1, 2.85, .3, .52), (1.05, 2.55, .3, .46), (1.85, 2.55, .1, .38), (2.25, 2.25, .2, .24), (-.35, 3.95, -.3, .46), (.9, 3.65, -.4, .44)]):
        q = [(A((x, y, z)) + (d := R.normal(size=3)) / np.linalg.norm(d) * r * A((1.0, .62, .6)) * R.uniform(.62, .92), None, r * R.uniform(.28, .44)) for _ in range(20)] + [((x, y, z), None, r * .66)]; S.add(soft(q, h=.024, k=.02), 'bloss', None, None, True, .95, seed=i)
        fl = [] ; c = A((x, y, z))
        for _ in range(int(20 * r / .5)):
            d = R.normal(size=3); d[2] = abs(d[2]) + .5; d /= np.linalg.norm(d); p = c + d * r * A((1.18, .92, 1.02)); a0 = R.uniform(0, 6); s = R.uniform(.045, .065); fl.append(extrude([(np.cos(a0 + t) * s * (.62 + .42 * abs(np.cos(t * 2.5))), np.sin(a0 + t) * s * (.62 + .42 * abs(np.cos(t * 2.5)))) for t in np.linspace(0, 2 * pi, 26)[:-1]], .01).apply_translation(p))
        S.add(join(*fl), 'clothC', None, None, False, .55)
    return draw(S, -2.6, 2.7, -.35, 4.5, 300, zp=0, cam=(0, 2, 18), line=.0125, ao=.2)
def front():                                              # bamboo fence with festival curtains
    S = Scene(); w = 2.35
    for i in range(-5, 6):
        x = i * w; c = ('clothN', 'clothC', 'clothR')[i % 3]; k = ('clothC', 'clothR', 'clothC')[i % 3]
        def crest(p, n, k=k, c=c, i=i):
            u, v = p[:, 0], p[:, 1] + .36; r = np.hypot(u, v); m = np.full(len(p), M(c), np.int16); s = np.zeros(len(p), np.int32); g = np.abs(np.abs(u) - w * .37) < .10; m[g] = M(k); s[g] = 1; o = (r < .27) & (r > .215); m[o] = M(k); s[o] = 2
            if i % 2: e = (((np.abs(u) - .085) / .058) ** 2 + ((v - .07) / .058) ** 2 < 1) | ((u / .165) ** 2 + ((v + .035) / .095) ** 2 < 1)
            else: e = ((u / .115) ** 2 + ((v - .02) / .15) ** 2 < 1) | ((np.abs(u) < .16) & (v < -.05) & (v > -.13)); 
            m[e] = M(k); s[e] = 3; z = (((np.abs(u) - (.085 if i % 2 else .045)) / .02) ** 2 + ((v - (.075 if i % 2 else .05)) / .034) ** 2 < 1) & e; m[z] = M('blk'); s[z] = 4; b = p[:, 1] > -.045; m[b] = M('blk'); s[b] = 5; return m, s
        S.add(drape(w - .10, .78, 6, .045, 90), c, T(x, .86, 0), crest, True, 1.05, seed=i % 4)
        X = x - w / 2; S.add(cyl((X, -.1, .02), (X, 1.12, .02), .050, .046, 14), 'bamboo', None, lambda p, n: (np.full(len(p), M('bamboo'), np.int16), (np.abs((p[:, 1] % .30) - .15) < .012).astype(np.int32)), True); S.add(tube([(X + np.cos(a) * .062, .90 + a * .008, .02 + np.sin(a) * .062) for a in np.linspace(0, 14, 40)], .016, 6), 'clothC', None, None, True, .7)
    S.add(cyl((-13, .90, .02), (13, .90, .02), .032, n=12), 'bamboo', None, lambda p, n: (np.full(len(p), M('bamboo'), np.int16), (np.abs((p[:, 0] % .55) - .27) < .010).astype(np.int32)), True)
    return draw(S, -10, 10, -.04, 1.16, 202, zp=0, cam=(0, 1.9, 13.8), line=.0120, ao=.1)
def lion():                                               # sits on a block and guards the wall
    S = Scene(); R = np.random.default_rng(4); add = lambda m, c='stone', p=None, sm=True, l=1.: S.add(m, c, None, p, sm, l)
    add(box(0, .17, 0, 1.36, .32, 1.1), 'stone', lambda p, n: (np.where((n[:, 1] > .6) & (ns(p, 4., 2) > .52), M('moss'), M('stone')).astype(np.int16), np.zeros(len(p), np.int32)), False); add(box(0, .42, 0, 1.16, .20, .94), 'stone', None, False); add(box(0, .56, 0, 1.26, .10, 1.02), 'stone', lambda p, n: (np.where(ns(p, 5., 8) > .60, M('moss'), M('stone')).astype(np.int16), np.zeros(len(p), np.int32)), False)
    Y = .60; add(soft([((-.26, Y + .24, 0), (.08, Y + .62, 0), .27, .22), ((-.32, Y + .16, .16), (-.12, Y + .08, .26), .17, .10), ((-.32, Y + .16, -.16), (-.12, Y + .08, -.26), .17, .10), ((.14, Y + .55, .13), (.24, Y + .06, .17), .115, .085), ((.14, Y + .55, -.13), (.24, Y + .06, -.17), .115, .085), ((.24, Y + .05, .17), (.34, Y + .05, .18), .095, .085), ((.24, Y + .05, -.17), (.34, Y + .05, -.18), .095, .085), ((-.10, Y + .06, .27), (.0, Y + .05, .28), .085, .08)], h=.014, k=.03))
    for i in range(3): add(soft([((.30 + 0, Y + .055, .12 + i * .05), (.40, Y + .04, .125 + i * .05), .032, .034)], h=.008), l=.8)
    # tail and mane out of curls
    curl = lambda c, r, s=1: add(tube([(c[0] + np.cos(a * s) * r * (1 - a / 13), c[1] + np.sin(a * s) * r * (1 - a / 13), c[2] + a * .006) for a in np.linspace(0, 11, 44)], r * .36, 8), 'stone', None, True, .9)
    add(soft([((-.50, Y + .28, 0), (-.66, Y + .62, 0), .10, .15), ((-.66, Y + .62, 0), (-.54, Y + .92, 0), .15, .06)], h=.014, k=.03)); curl((-.64, Y + .60, .13), .12); curl((-.56, Y + .82, .10), .085, -1)
    H = A((.26, Y + .92, .02)); add(soft([(H, None, .25, None, (1.05, .95, .95)), (H + A((.18, -.05, .05)), (H + A((.27, -.06, .05))), .15, .13, (1, .8, 1.1)), (H + A((.12, .14, .15)), (H + A((.24, .12, .13))), .065, .05), (H + A((-.02, .20, .16)), H + A((-.08, .30, .18)), .06, .02)], h=.012, k=.022))
    add(soft([(H + A((.10, -.20, .05)), H + A((.27, -.22, .06)), .10, .085, (1, .62, 1.1))], h=.012)); add(soft([(H + A((.14, -.145, .07)), H + A((.30, -.150, .08)), .085, .075, (1, .5, 1.1))], h=.010), 'verm')
    for x in (.20, .33): add(cyl(H + A((x, -.10, .18)), H + A((x, -.185, .185)), .022, .003, 8), 'clothC', None, False, .8)
    def eye(p, n): u, v = p[:, 0] - H[0] - .19, p[:, 1] - H[1] - .035; m = np.full(len(p), M('gilt'), np.int16); s = np.ones(len(p), np.int32); k = np.hypot(u - .012, v + .012) < .018; m[k] = M('blk'); s[k] = 2; l = v > .016 - u * .55; m[l] = M('stone'); s[l] = 3; b = np.abs(v - .016 + u * .55) < .009; m[b] = M('blk'); s[b] = 3; return m, s
    add(soft([(H + A((.19, .035, .175)), None, .060)], h=.007), 'gilt', eye); add(soft([(H + A((.33, .035, .05)), None, .055, None, (.9, .7, 1.2))], h=.010))
    for i, (x, y, r) in enumerate([(-.10, .20, .095), (-.20, .06, .10), (-.21, -.10, .10), (-.14, -.25, .10), (.0, -.32, .085), (-.02, .02, .085), (-.05, -.14, .085)]): curl(H + A((x, y, .20 - abs(x) * .2)), r, 1 if i % 2 else -1); add(soft([(H + A((x, y, .10)), None, r * 1.1)], h=.014))
    return draw(S, -.86, .84, -.10, 1.96, 420, zp=0, cam=(1.5, 1.9, 11), line=.0135, ao=.16)
def floor():
    S = Scene(); R = np.random.default_rng(21); W, z0, z1 = 26., -4.9, 3.35; rows = []; z = z0
    while z < z1: d = R.uniform(.52, .80); rows.append((z, min(d, z1 + .3 - z))); z += d
    for j, (z, d) in enumerate(rows):
        x = -W / 2 + R.uniform(-.8, 0)
        while x < W / 2:
            w = R.uniform(.8, 1.7); g = .010; q = [(x + g, z + g), (x + w - g, z + g), (x + w - g, z + d - g), (x + g, z + d - g)]; p = []
            for (a, b), (c, e) in zip(q, q[1:] + q[:1]): p += [(a + (c - a) * t + R.normal() * .010, b + (e - b) * t + R.normal() * .010) for t in np.linspace(.05, .95, 6)]
            m = extrude([(a, -b) for a, b in p], .10); m.apply_transform(T(0, -.10 + R.uniform(-.012, .012), 0, -pi / 2 + R.normal() * .010, 0, R.normal() * .010 * 0)); S.add(m, ('slab', 'slab', 'slab2', 'slab3')[R.integers(4)], None, None, False, 1.); x += w
    n = 60
    S.add(box(0, -.14, 0, W, .10, 12), 'moss', None, lambda p, n: (np.where(ns(p, (1.2, 1, 1.2), 6) > .5, M('moss'), M('bark')).astype(np.int16), np.zeros(len(p), np.int32)), False, .5)
    for i in range(46):                                   # cracks and small tufts of grass
        x, z = R.uniform(-W / 2, W / 2), R.uniform(z0, z1); a = R.uniform(0, 6); p = [(x, .004, z)]
        for _ in range(R.integers(3, 6)): a += R.normal() * .8; p.append((p[-1][0] + np.cos(a) * .10, .004, p[-1][2] + np.sin(a) * .07))
        S.add(tube(p, np.linspace(.008, .003, len(p)), 5), 'blk', None, None, True, .35)
    # petals
    for i in range(260): x, z = R.uniform(-W / 2, W / 2), R.uniform(z0, z1); S.add(extrude([(0, 0), (.022, .016), (.05, .012), (.062, 0), (.05, -.012), (.022, -.016)], .003), 'bloss', T(x, .006, z) @ T(rx=-pi / 2, s=R.uniform(.8, 1.3)) @ T(rz=R.uniform(0, 6)), None, False, .5)
    # the old crest in the middle: two rings and the swirl
    k = lambda r0, r1: trimesh.util.concatenate([lathe([(r0, 0), (r0, .012), (r1, .012), (r1, 0)], 90)]); [S.add(k(a, b), 'slab3', T(0, .0, .35, s=(1, 1, .92)), None, False, .8) for a, b in ((1.62, 1.72), (1.30, 1.36))]
    for t0 in (0, 2 * pi / 3, 4 * pi / 3): p = [(np.cos(t0 + a) * (.20 + a * .27), .0, .35 + np.sin(t0 + a) * (.20 + a * .27) * .92) for a in np.linspace(0, 3.4, 30)]; S.add(tube(p, .13 * np.sin(np.linspace(.35, pi - .05, 30)) + .01, 8), 'slab2', T(0, 0, 0, s=(1, .16, 1)), None, True, .8)
    return draw(S, -W / 2, W / 2, -z1, -z0, 156, line=.0088, ss=2, ao=0, top=True, wob=1.4, light=A([-.45, .72, .52]))
JOB = dict(sky=(sky, 'temple-sky', 82), back=(back, 'temple-back', 84), tree=(tree, 'temple-tree', 84), front=(front, 'temple-front', 86), lion=(lion, 'temple-lion', 88), floor=(floor, 'temple-floor', 80))
if __name__ == '__main__':
    for k in sys.argv[1:] or JOB: f, n, q = JOB[k]; im = f(); save(im[..., :3] if k in ('sky', 'floor') else im, OUT + n + '.webp', q)
