"""The boxing ring: hall, stands, barrier, corner posts and the floor, as models that are drawn like the fighters. python build/ring.py [hall|front|postl|postr|floor|lamps ...]"""
import sys
from drawn import *
from crowd import signpic
A = np.array; pi = np.pi; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img/')
wood = (3., 26., 26.)
for n, l, d, m, h, f in [('steel', '#8d97a0', '#36404e', '#5c6876', '#cfd6d2', (6., 2., 6.)), ('dark', '#56606e', '#262c38', '#3b4452', '#7d8a94', (3., 3., 3.)), ('hall', '#5d6a78', '#2f3645', '#434e5f', '#7c8a92', (.8, .8, .8)), ('beam', '#7d8894', '#30394a', '#525e6e', '#b5bfc0', (2., 2., 2.)),
    ('red', '#c4492c', '#4d2228', '#7e2f2a', '#e87a4a', (5., 5., 5.)), ('navy', '#44607c', '#212a3c', '#324560', '#6f93a8', (5., 5., 5.)), ('cream', '#ead9ab', '#8f8379', '#c2b092', '#f8eecb', (5., 5., 5.)), ('mustard', '#dca43a', '#6b4630', '#a87432', '#f4d070', (5., 5., 5.)), ('green', '#6f9a4c', '#2f4a48', '#4c7250', '#a8c86a', (5., 5., 5.)), ('teal', '#3f7f7c', '#22384a', '#305c66', '#74aca0', (5., 5., 5.)),
    ('canvas', '#efe2c4', '#a3968a', '#d3c3a6', '#fbf3dc', (.7, .7, .7)), ('lamp', '#fff0c0', '#e0a850', '#f6d080', '#fffbe8', (3., 3., 3.)), ('light', '#fff4d4', '#fff4d4', '#fff4d4', '#fff4d4', (3., 3., 3.)), ('wood', '#b07a48', '#4a3030', '#7c5038', '#d8a468', (4., 30., 30.)), ('towel', '#f0e6cc', '#8f8982', '#c8b99e', '#fff8e4', (8., 8., 8.)), ('black', '#3a3640', '#17151b', '#26232b', '#66626c', (6., 6., 6.))]: pal(n, l, d, m, h, n=f, amp=.09, hk=.98 if n not in ('steel', 'red', 'navy') else .88)
CAM = (0, 2.02, 9.6)
def pic(t, w, h, col, back): f = signpic(t, w, h, col); return lambda p, n: (lambda q: (np.where(q[1] > 0, M(col), M(back)).astype(np.int16), q[1]))(f(p, n))
def drape(w, h, folds=5, deep=.05, n=60, wave=.0):       # hanging cloth
    x, y = np.meshgrid(np.linspace(-w / 2, w / 2, n), np.linspace(0, -h, n)); k = (y / -h); z = np.sin(x / w * folds * 2 * pi + 1) * deep * (.25 + .75 * k) + np.sin(x / w * folds * 3.3 * pi) * deep * .4 * k; y = y - np.abs(np.sin(x / w * pi * wave)) * .0; v = np.stack([x, y, z], -1).reshape(-1, 3); i = np.arange(n * n).reshape(n, n); f = np.concatenate([np.stack([i[:-1, :-1], i[1:, :-1], i[:-1, 1:]], -1).reshape(-1, 3), np.stack([i[:-1, 1:], i[1:, :-1], i[1:, 1:]], -1).reshape(-1, 3)]); m = trimesh.Trimesh(v, f, process=False); m.vertex_normals; return m
def badge(who, back):                                     # the two heads as a sign on cloth
    def f(p, n):
        x, y = p[:, 0], p[:, 1]; m = np.full(len(p), M(back), np.int16); s = np.zeros(len(p), np.int32)
        r = (x / .62) ** 2 + ((y + 1.25) / .62) ** 2 < 1; m[r] = M('cream'); s[r] = 1; b = np.abs(y + .28) < .07; b |= np.abs(y + 2.25) < .07; m[b] = M('mustard'); s[b] = 9
        if who == 'frog': g = ((x / .43) ** 2 + ((y + 1.34) / .28) ** 2 < 1) | (((np.abs(x) - .24) / .15) ** 2 + ((y + 1.08) / .15) ** 2 < 1); m[g] = M('green'); s[g] = 2; e = ((np.abs(x) - .24) / .10) ** 2 + ((y + 1.08) / .10) ** 2 < 1; m[e] = M('mustard'); s[e] = 3; k = (((np.abs(x) - .22) / .035) ** 2 + ((y + 1.09) / .055) ** 2 < 1) | ((np.abs(y + 1.40 - x * x * .6) < .014) & (np.abs(x) < .32)) | (e & (y > -1.06 + (np.abs(x) - .24) * .7)); m[k] = M('black')
        else: g = ((x / .36) ** 2 + ((y + 1.18) / .40) ** 2 < 1) | ((np.abs(x) < .36 + .10 * np.sin(x * 20)) & (y < -1.18) & (y > -1.62 + .05 * np.sin(x * 24))); g &= r; m[g] = M('green'); s[g] = 2; u = np.abs(x); k = (((u - .15) * .84 - (y + 1.12) * .54) / .055) ** 2 + (((u - .15) * .54 + (y + 1.12) * .84) / .12) ** 2 < 1; m[k] = M('black'); s[k] = 3
        return m, s
    return f

def hall():
    S = Scene(); add = lambda m, c, paint=None, smooth=False, line=1., tf=None, shade=0.: S.add(m, c, tf, paint, smooth, line, shade=shade)
    bricks = lambda p, n: (np.full(len(p), M('hall'), np.int16), ((np.floor(p[:, 1] / .42)).astype(int) * 31 + np.floor((p[:, 0] + (np.floor(p[:, 1] / .42) % 2) * .6) / 1.2).astype(int)) % 61)
    add(box(0, 4, -19, 50, 30, .4), 'hall', bricks, line=.5, shade=-.12)
    # stands as steps, the crowd sits in front of them (the lower rows come later, one by one)
    for i in range(9): add(box(0, -1.4 + i * .62, -10.4 - i * .95, 40, .62, .95), 'dark', None, line=.8, shade=-.06); add(box(0, -1.10 + i * .62, -9.90 - i * .95, 40, .05, .06), 'steel', line=.5, shade=-.1)
    # the balcony with its front, lights and cloths
    add(box(0, 5.25, -17.2, 44, .30, 3.0), 'dark'); add(box(0, 5.62, -15.75, 44, .95, .14), 'navy', lambda p, n: (np.where(np.abs(p[:, 1] - 5.62) > .36, M('mustard'), M('navy')).astype(np.int16), (np.abs(p[:, 1] - 5.62) > .36).astype(np.int32)))
    for i in range(-9, 10): add(box(i * 2.2 + 1.1, 5.62, -15.64, .12, 1.0, .12), 'beam'); add(lathe([(0, .10), (.09, .08), (.12, 0), (.09, -.08), (0, -.10)], 16), 'lamp', None, True, .7, T(i * 2.2, 5.62, -15.62))
    for i in range(-9, 10): add(tube([(i * 2.2 + 1.1 + t * 2.2, 5.18 - .34 * np.sin(t * pi), -15.6) for t in np.linspace(0, 1, 12)], .035, 6), 'red', None, True, .7)
    for x, w, c in [(-8.2, 'frog', 'red'), (-5.0, 'slime', 'navy'), (5.0, 'frog', 'navy'), (8.2, 'slime', 'red')]: add(drape(1.9, 2.55), c, badge(w, c), True, 1.1, T(x, 9.05, -14.2)); add(cyl((x - 1.05, 9.08, -14.2), (x + 1.05, 9.08, -14.2), .055), 'mustard', None, True)
    # iron pillars and the roof
    for x in (-13.2, -9.9, -3.3, 3.3, 9.9, 13.2): add(box(x, 6, -15.2, .16, 24, .5), 'beam'); add(box(x, 6, -14.95, .5, 24, .10), 'beam'); [add(box(x + q * .2, y, -14.88, .06, .06, .04), 'steel', line=.5) for q in (-1, 1) for y in np.arange(2.6, 13, .45)]
    for y, z in ((9.6, -13.4), (10.6, -11.6), (12.2, -12.4)):
        for q in (0, .95): add(box(0, y + q, z, 44, .13, .13), 'beam')
        n = 34; xs = np.linspace(-20, 20, n); [add(cyl((xs[i], y + (i % 2) * .95, z), (xs[i + 1], y + ((i + 1) % 2) * .95, z), .05, n=8), 'beam', None, True, .8) for i in range(n - 1)]
    return draw(S, -15.2, 15.2, -1.0, 11.6, 134, zp=-15., cam=CAM, line=.021, ao=.7)
def front():                                              # padded barrier with signs, in front of the first row
    S = Scene(); w = 2.0; T_ = [('KRAKATO', 'cream', 'red'), ('RIBBIT', 'navy', 'cream'), ('GLUB!', 'cream', 'teal'), ('HIT!', 'red', 'mustard')]
    for i in range(-5, 6):
        x = i * (w + .06); t, c, b = T_[i % 4]; S.add(soft([((-w / 2 + .10, q, 0), (w / 2 - .10, q, 0), .125, .125, (1, 1, .8)) for q in (-.20, -.02, .16)], h=.02, k=.02, fold=(.012, 6)), b, T(x, 0, 0), pic(t, w * .94, .52, c, b), True, seed=i % 5)
        S.add(cyl((x - w / 2 - .03, -.5, -.02), (x - w / 2 - .03, .40, -.02), .045), 'steel', None, None, True); S.add(cyl((x - w / 2 - .03, .40, -.02), (x - w / 2 - .03, .46, -.02), .065, .03), 'steel', None, None, True)
    S.add(box(0, -.82, -.08, 24, .92, .06), 'dark', None, lambda p, n: (np.full(len(p), M('dark'), np.int16), (np.floor(p[:, 0] / 1.03).astype(int) % 50) * 2 + (p[:, 1] < -1.12)), False, .8)
    return draw(S, -9.8, 9.8, -1.27, .52, 206, zp=.0, cam=(0, 1.9, 13.8), line=.0125, ao=.1)
def post(k):                                             # k: -1 left, 1 right. Bucket and towel are on the outside
    S = Scene(); R = np.random.default_rng(3); S.add(cyl((0, -.15, 0), (0, 1.94, 0), .075, n=28), 'steel', None, None, True); S.add(lathe([(0, .10), (.05, .09), (.095, .04), (.10, 0), (.085, -.03), (.085, -.06), (0, -.06)]), 'mustard', T(0, 2.0, 0), None, True); S.add(lathe([(0, .05), (.16, .05), (.20, 0), (.20, -.03), (0, -.03)]), 'steel', T(0, .01, 0), None, True)
    # the big pad with laces, folds and tape
    f = signpic('KRAKATO', 1.20, .22, 'cream')
    def lace(p, n):
        q = f(np.stack([p[:, 1] - 1.05, -p[:, 0], p[:, 2]], 1), np.stack([n[:, 0], n[:, 1], n[:, 2]], 1)); m = np.where(q[1] > 0, M('cream'), M('red')).astype(np.int16); s = q[1].copy(); e = np.abs(np.abs(p[:, 1] - 1.05) - .72) < .035; m[e] = M('cream'); s[e] = 2; return m, s
    S.add(soft([((0, .36, .10), (0, 1.74, .10), .16, .16, (1.02, 1, .9))], h=.012, k=.02, fold=(.022, 5)), 'red', None, lace, True, 1.1)
    for y in (.62, 1.08, 1.54):                           # where the ropes are tied
        S.add(soft([((-.17, y, .06), (.17, y, .06), .062, .062, (1, 1, 1.4))], h=.01), 'black', None, None, True) if 0 else None
        for q in (-1, 1): S.add(cyl((q * .10, y, -.02), (q * .30, y, -.10), .030), 'steel', None, None, True); S.add(lathe([(.02, -.05), (.05, -.05), (.05, .05), (.02, .05)], 6), 'steel', T(q * .24, y, -.075, 0, 0, pi / 2), None, False)
    # bucket, stool and towel behind the post
    S.add(lathe([(0, 0), (.15, 0), (.20, .30), (.21, .30), (.21, .33), (.185, .33), (.14, .05), (0, .05)], 30), 'steel', T(k * .50, -.02, -.55), None, True); S.add(tube([(k * .50 + np.cos(a) * .2, .32 + np.sin(a) * .13, -.40) for a in np.linspace(pi, 2 * pi, 12)], .009, 6), 'black', None, None, True)
    S.add(drape(.34, .34, 2, .03, 40), 'towel', T(k * .42, .36, -.30, -.12, -k * .15), lambda p, n: (np.where(np.abs(p[:, 1] + .25) < .022, M('red'), M('towel')).astype(np.int16), (np.abs(p[:, 1] + .25) < .022).astype(np.int32)), True)
    return draw(S, -.63 + k * .17, .63 + k * .17, -.16, 2.16, 420, zp=0, cam=(-k * 5.3, 2.0, 12.6), line=.0135, ao=.12)
def floor():                                              # seen from above: canvas with folds, seams, stains; the logo comes on top in the game
    S = Scene(); n = 700; W, D = 11.2, 6.6; x, z = np.meshgrid(np.linspace(-W / 2, W / 2, n), np.linspace(-3.35, 3.25, n // 2)); q = np.stack([x.ravel(), 0 * x.ravel(), z.ravel()], 1); r = lambda f, o: (1 - np.abs(2 * ns(q, f, o) - 1)) ** 7; y = (r((.42, 1, .9), 3) * .040 + r((1.3, 1, .5), 9) * .018 + ns(q, 1.1, 5) * .02); i = np.arange(len(q)).reshape(x.shape); f = np.concatenate([np.stack([i[:-1, :-1], i[1:, :-1], i[:-1, 1:]], -1).reshape(-1, 3), np.stack([i[:-1, 1:], i[1:, :-1], i[1:, 1:]], -1).reshape(-1, 3)]); m = trimesh.Trimesh(q + np.stack([0 * y, y, 0 * y], 1), f, process=False)
    def paint(p, nn):
        X, Z = p[:, 0], p[:, 2]; m = np.full(len(p), M('canvas'), np.int16); s = np.zeros(len(p), np.int32); e = (np.abs(X) > 5.02) | (Z < -2.86); m[e] = M('red'); s[e] = 1; g = ~e & ((np.abs(X) > 4.86) | (Z < -2.62)); m[g] = M('navy'); s[g] = 2
        t = ~e & ~g & (np.abs(np.abs(X) - 3.55 - .006 * np.sin(Z * 9)) < .013); m[t] = M('steel'); k = (np.abs(np.abs(X) - 3.55) < .05) & (np.sin(Z * 34) > .55) & ~e & ~g; m[k] = M('steel'); a = ns(p, (.55, 1, 1.1), 21); return m, s, np.where(a > .66, -.10, 0) + np.where(ns(p, (9., 1, 9.), 4) > .80, -.12, 0)
    S.add(m, 'canvas', None, paint, True, 1.); return draw(S, -W / 2, W / 2, -3.25, 3.35, 300, line=.020, ss=1, ao=0, top=True, wob=2, light=np.array([-.52, .62, .58]))
def lamps():
    S = Scene()
    for q in (0, .42): S.add(box(0, .95 + q, 0, 7.4, .07, .07), 'beam'); S.add(box(0, .95 + q, -.42, 7.4, .07, .07), 'beam')
    xs = np.linspace(-3.6, 3.6, 17); [S.add(cyl((xs[i], .95 + (i % 2) * .42, 0), (xs[i + 1], .95 + ((i + 1) % 2) * .42, 0), .022, n=8), 'beam', None, None, True, .7) for i in range(16)]
    for i in range(6): x = -2.75 + i * 1.1; S.add(cyl((x, .95, -.1), (x, .72, -.1), .03), 'steel', None, None, True); S.add(lathe([(0, .30), (.12, .28), (.17, .20), (.34, .02), (.36, -.02), (.33, -.02), (.15, .14), (0, .16)], 40), 'dark', T(x, .46, -.1, .20), None, True); S.add(soft([((0, 0, 0), None, .17, None, (1.7, .55, 1.7))], h=.012), 'lamp', T(x, .43, -.07, .2), None, True, .8)
    return draw(S, -3.8, 3.8, .28, 1.5, 270, zp=0, cam=(0, -3.2, 13), line=.0115, ao=.15)
JOB = dict(hall=(hall, 'ring-hall', 84), front=(front, 'ring-front', 86), postl=(lambda: post(-1), 'ring-post-l', 88), postr=(lambda: post(1), 'ring-post-r', 88), floor=(floor, 'ring-floor', 80), lamps=(lamps, 'ring-lamps', 84))
if __name__ == '__main__':
    for k in sys.argv[1:] or JOB: f, n, q = JOB[k]; im = f(); save(im[..., :3] if k in ('hall', 'floor') else im, OUT + n + '.webp', q)
