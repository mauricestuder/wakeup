"""The crowd: every spectator is a small 3D figure, drawn like the fighters. Two pictures each, calm and cheering, on one sheet per arena.
python build/crowd.py ring|temple [only these numbers, to a test picture]"""
import os, sys
if __name__ != 'crowd': os.environ.setdefault('NUMBA_NUM_THREADS', '1')      # many helpers with one thread each
from drawn import *
np.seterr(all='ignore')
A = np.array; pi = np.pi
# ---- colours: the shadows are the fighters' navy and plum
for n, c in dict(green='#5d9156', olive='#8a9a4c', teal='#4f8f8a', orange='#d98a3f', brown='#a06a42', grey='#a39a94', white='#e6dcc4', pink='#dd9a8c', blue='#5f86a8', yellow='#e8b84a', purple='#8a6fa0', dkbrown='#7a5240').items(): pal('s_' + n, c)
pal('s_green', '#5d9156', '#37485a', '#446a64', '#8cb263'); pal('cream', '#ead9ab', '#8f8982', '#c0b092', '#f7eccb')
for n, c in dict(rust='#bd4e28', navy='#465f78', mustard='#d9a03c', cream='#e6d6b2', teal='#3f7a78', plum='#7a4f68', olive='#7f8a48', black='#4a4650', sky='#86a5b0', red='#c8402c', rose='#c9787a').items(): pal('c_' + n, c, n=(9., 6., 9.), amp=.08, hk=1.0)
pal('c_rust', '#bd4e28', '#4d2a28', '#73382f', '#d9702f', n=(9., 6., 9.), amp=.08, hk=1.0)
for n, l, d, m, h in [('green', '#8bb23a', '#3d5e45', '#5f8a3e', '#c6dc78'), ('blue', '#6fb0b8', '#33506a', '#4c7f92', '#b9e0d8'), ('purple', '#a67fb8', '#4a3f66', '#745a90', '#dcbfe0'), ('amber', '#e6a53a', '#7a4430', '#b86f30', '#f8dc8c'), ('pink', '#e08a98', '#6e3f5c', '#ac5f78', '#f8cdc8')]: pal('g_' + n, l, d, m, h, n=(8., 5., 8.), amp=.13, hk=.86); pal('gd_' + n, m, mix(d, '#2c3a50', .4), d, l, n=(8., 5., 8.), amp=.10, hk=1.1)
pal('ink', '#1f1a17', '#14110f', '#1a1613', '#2a2420', hk=9); pal('eye', '#f3bf38', '#b0742c', '#dd9d2f', '#fbe08a', amp=.02, hk=1.2); pal('eyew', '#f2e8cd', '#a99f94', '#d8ccae', '#fff8e4', amp=.02, hk=1.2); pal('mouth', '#7c2c2c', '#3e1a20', '#5a2228', '#8c3430', hk=9); pal('tongue', '#d06a5a', '#8a3f42', '#b0524c', '#e08a76'); pal('horn', '#e4d2a4', '#7f7468', '#b8a584', '#f7ecca'); pal('gold', '#e2a93c', '#6e4a2a', '#b07a2e', '#fbe08a', hk=.80); pal('straw', '#dcb866', '#6b5038', '#a8844a', '#f0d68e', n=(30., 30., 30.)); pal('paper', '#efe3c8', '#9a8f84', '#cbbca0', '#fff6e0', hk=1.1); pal('beak', '#e0953a', '#7a4430', '#b86a30', '#f5c56a')

ball = lambda c, r, s=1: soft([(A(c, float), None, r, None, s)], h=max(.004, r / 9), k=.004)
def paint_eye(c, r, side, look, lid, slant, skin, white, slit):
    def f(p, n):
        u, v = (p[:, 0] - c[0]) / r, (p[:, 1] - c[1]) / r; m = np.full(len(p), M('eyew' if white else 'eye'), np.int16); s = np.ones(len(p), np.int32); q = ((u - look[0]) / (.24 if slit else .34)) ** 2 + ((v - look[1]) / (.50 if slit else .38)) ** 2 < 1; m[q] = M('ink'); s[q] = 2; g = ((u - look[0] + .12) / .12) ** 2 + ((v - look[1] - .16) / .12) ** 2 < 1; m[g] = M('eyew'); s[g] = 2
        t = (v > lid + slant * u * side) | (p[:, 2] < c[2] - r * .15); m[t] = M(skin); s[t] = 3; b = np.abs(v - lid - slant * u * side) < .13; b &= p[:, 2] > c[2] - r * .1; m[b] = M('ink'); s[b] = 3; return m, s
    return f
def face(skin, jaw=None, mouth=None, w=.10, y=-.09, smile=.4, open=0, teeth=True, zmin=.02, more=None, x0=0.):
    """the mouth is painted on: a line that gets thin at its ends, or an open mouth with teeth and a tongue. jaw: colour under the mouth"""
    def f(p, n):
        x, yy, z = p[:, 0] - x0, p[:, 1], p[:, 2]; m = np.full(len(p), M(skin), np.int16); s = np.zeros(len(p), np.int32); fr = (z > zmin); c = y + smile * x * x / max(w, .01) * 1.0
        if more: more(p, n, m, s)
        if jaw: j = fr & (yy < c - (.0 if open else 0)); m[j] = M(jaw); s[j] = 4
        if open:
            o = (x / w) ** 2 + ((yy - (y - open * .42)) / (open * .62)) ** 2; k = fr & (o < 1) & (yy < c + .012); m[k] = M('mouth'); s[k] = 5; g = k & (((x) / (w * .62)) ** 2 + ((yy - (y - open * .98)) / (open * .52)) ** 2 < 1); m[g] = M('tongue'); s[g] = 6
            if teeth: e = k & (yy > c - open * .20); m[e] = M('eyew'); s[e] = 7
        else: e = fr & (np.abs(x) < w) & (np.abs(yy - c) < .0075 * (1.15 - (np.abs(x) / w) ** 2)); m[e] = M('ink')
        return m, s
    return f
def head(S, kind, skin, G, mood, seed, eyes='eye'):
    """mood: 0 calm, 1 cheering. G: where the head is. Gives height and size of the hat"""
    R = np.random.default_rng(seed); add = lambda m, c, paint=None, smooth=True, line=1.: S.add(m, c, G, paint, smooth, line, seed=seed % 7); o = .085 * mood; sk = 's_' + skin; look = (R.uniform(-.25, .25), -.12); w = eyes == 'white'
    def eye(x, y, z, r, lid=.32, slant=.62, slit=False, sz=.75, both=True):
        for q in (-1, 1): c = (x * q, y, z); add(ball(c, r, (1, 1, sz)), sk, paint_eye(c, r, q, look, lid + .25 * mood, slant * (1 - .35 * mood), sk, w, slit), line=1.1)
    if kind == 'frog':
        add(soft([((-.09, 0, 0), (.09, 0, 0), .15, .15, (1.25, .84, 1.05)), ((-.07, -.05, .08), (.07, -.05, .08), .11, .11, (1.35, .72, 1.1)), ((-.135, .11, .04), None, .088), ((.135, .11, .04), None, .088)] + ([((0, -.13, .05), None, .13, None, (1.1, .7, 1))] if mood else []), k=.022), sk, face(sk, 'cream', w=.17, y=-.055, smile=.42, open=o * 1.1, teeth=False)); eye(.137, .128, .085, .072, slit=False); return .215, .17
    if kind == 'cat':
        def st(p, n, m, s): q = (np.sin(p[:, 0] * 60 + 1.5) > .35) & (p[:, 1] > .08) & (np.abs(p[:, 0]) < .11) & (p[:, 2] > 0); m[q] = M('s_dkbrown' if skin != 'grey' else 'c_black'); s[q] = 8; e = (p[:, 1] > .17) & (np.abs(np.abs(p[:, 0]) - .15) < .032 * (1 - (p[:, 1] - .17) / .13)) & (n[:, 2] > .3); m[e] = M('s_pink'); s[e] = 9
        add(soft([((-.03, 0, 0), (.03, 0, 0), .175, .175, (1.08, .92, .95)), ((-.10, .12, 0), (-.165, .30, .0), .075, .018, (1, 1, .7)), ((.10, .12, 0), (.165, .30, .0), .075, .018, (1, 1, .7))], k=.016), sk, face(sk, more=st, w=.0, y=9)); add(soft([((-.038, -.07, .135), None, .062), ((.038, -.07, .135), None, .062), ((0, -.115, .12), None, .05)], k=.008), 'cream', face('cream', w=.055, y=-.088, smile=.6, open=o * .75)); add(ball((0, -.035, .195), .021, (1.3, .8, .8)), 's_pink')
        for q in (-1, 1): [add(tube([(q * .08, -.065 + i * .018, .18), (q * .17, -.07 + i * .035, .16), (q * .25, -.09 + i * .055, .11)], (.004, .003, .001), 5), 'ink', line=.2) for i in range(3)]
        eye(.082, .035, .125, .056, slit=True); return .13, .165
    if kind in ('bear', 'panda'):
        def pt(p, n, m, s):
            if kind == 'panda': q = ((np.abs(p[:, 0]) - .085) / .062) ** 2 + ((p[:, 1] - .03 + (np.abs(p[:, 0]) - .085) * .5) / .068) ** 2 < 1; q &= p[:, 2] > 0; q |= p[:, 1] > .165; m[q] = M('c_black'); s[q] = 8
        add(soft([((0, 0, 0), None, .195, None, (1.08, .95, .95)), ((-.155, .155, -.02), None, .066, None, (1, 1, .6)), ((.155, .155, -.02), None, .066, None, (1, 1, .6)), ((-.09, -.08, .04), (.09, -.08, .04), .12)], k=.014), sk, face(sk, more=pt, y=9)); add(soft([((0, -.065, .15), None, .086, None, (1.15, .85, .95))] + ([((0, -.12, .12), None, .07)] if mood else [])), 'cream', face('cream', w=.06, y=-.085, smile=.7, open=o * .85)); add(ball((0, -.025, .225), .031, (1.35, .8, .8)), 'ink'); eye(.082, .045, .155, .040, lid=.4); return .14, .185
    if kind == 'rabbit':
        def pt(p, n, m, s): q = (p[:, 1] > .20) & (np.abs(np.abs(p[:, 0]) - .075 - (p[:, 1] - .2) * .13) < .021) & (n[:, 2] > .4) & (p[:, 1] < .45); m[q] = M('s_pink'); s[q] = 8
        b = .10 if seed % 2 else 0; add(soft([((0, 0, 0), None, .172, None, (1.05, 1, .95)), ((-.06, .13, -.02), (-.10, .47, -.02), .045, .042, (1, 1, .5)), ((.06, .13, -.02), (.11 + b, .47 - b * 1.2, -.02), .045, .042, (1, 1, .5))], k=.014), sk, face(sk, more=pt, y=9)); add(soft([((-.036, -.06, .125), None, .058), ((.036, -.06, .125), None, .058), ((0, -.10, .10), None, .055)], k=.008), 'cream', face('cream', w=.05, y=-.075, smile=.5, open=o * .8)); add(ball((0, -.025, .18), .018, (1.4, .8, .8)), 's_pink')
        for q in (-1, 1): add(box(q * .0145, -.112, .172, .026, .046, .012), 'eyew', None, False, .8)
        eye(.078, .035, .125, .05); return .13, .16
    if kind == 'croc':
        J = -.055 - .11 * mood; add(soft([((0, .02, -.02), None, .16, None, (1.05, .85, 1)), ((0, .0, .06), (0, -.015, .40), .115, .082, (1.1, .60, 1)), ((-.045, .025, .43), None, .03), ((.045, .025, .43), None, .03), ((-.085, .10, .03), None, .062), ((.085, .10, .03), None, .062)], k=.014), sk, face(sk, w=.02, y=9)); add(soft([((0, -.07, .0), (0, J - .03, .37), .10, .062, (1.05, .5, 1))]), 'cream')
        if mood: add(soft([((0, -.055, .05), (0, J - .005, .30), .06, .04, (1, .5, 1))]), 'tongue')
        for i in range(6):
            for q in (-1, 1): z = .13 + i * .052; add(cyl((q * (.112 - i * .005), -.035, z), (q * (.112 - i * .005), -.035 - .042, z), .014, .001, 6), 'horn', None, False, .7)
        for i in range(4): add(soft([((0, .13 - i * .015, -.05 - i * .05), (0, .175 - i * .015, -.07 - i * .05), .03, .005)]), sk)
        eye(.088, .108, .065, .052); return .13, .15
    if kind == 'bird':
        add(soft([((0, 0, 0), None, .172, None, (1, 1.02, .95))] + [((x, .14, -.02), (x * 2.2, .14 + l, -.05), .035, .008) for x, l in ((-.045, .09), (0, .14), (.045, .09))] + [((-.12, -.09, .02), (-.17, -.15, 0), .05, .012), ((.12, -.09, .02), (.17, -.15, 0), .05, .012)], k=.012), sk, face(sk, 'cream', w=.03, y=-.10, smile=.5)); add(soft([((0, -.01, .13), (0, -.055, .33), .068, .010, (1.1, .85, 1)), ((0, -.04, .30), (0, -.085, .335), .016, .006)]), 'beak'); J = .07 * mood; add(soft([((0, -.055, .13), (0, -.075 - J, .26), .045, .010, (1.1, .6, 1))]), 'beak'); eye(.083, .045, .125, .060); return .12, .155
    if kind == 'owl':
        def pt(p, n, m, s): q = ((np.abs(p[:, 0]) - .085) ** 2 + (p[:, 1] - .03) ** 2 < .098 ** 2) & (p[:, 2] > 0); m[q] = M('cream'); s[q] = 8
        add(soft([((0, 0, 0), None, .195, None, (1.05, .95, .9)), ((-.12, .12, .02), (-.20, .27, -.02), .06, .010), ((.12, .12, .02), (.20, .27, -.02), .06, .010)], k=.014), sk, face(sk, more=pt, y=9)); add(soft([((0, -.02, .165), (0, -.085, .20), .032, .006)]), 'beak')
        if mood: add(soft([((0, -.075, .155), (0, -.115, .175), .024, .006)]), 'beak')
        eye(.085, .03, .125, .070, lid=.5); return .15, .18
    if kind == 'pig':
        add(soft([((0, 0, 0), None, .19, None, (1.08, .96, .92)), ((-.09, -.08, .05), (.09, -.08, .05), .11), ((-.13, .13, .02), (-.21, .16, .09), .055, .012, (1, 1, .6)), ((.13, .13, .02), (.21, .16, .09), .055, .012, (1, 1, .6))], k=.013), sk, face(sk, w=.085, y=-.105, smile=.5, open=o))
        def ns_(p, n): m = np.full(len(p), M(sk), np.int16); s = np.zeros(len(p), np.int32); q = ((np.abs(p[:, 0]) - .028) / .013) ** 2 + ((p[:, 1] + .02) / .024) ** 2 < 1; q &= n[:, 2] > .3; m[q] = M('ink'); return m, s
        add(soft([((0, -.02, .15), (0, -.02, .215), .066, .064, (1.2, .88, 1))]), sk, ns_); eye(.092, .055, .135, .043); return .13, .18
    if kind == 'fox':
        def pt(p, n, m, s): q = (p[:, 1] < -.03 + np.abs(p[:, 0]) * .55) & (p[:, 2] > -.02); m[q] = M('cream'); s[q] = 8; e = p[:, 1] > .24; m[e] = M('c_black'); s[e] = 9
        add(soft([((0, 0, 0), None, .165, None, (1.12, .92, .95)), ((0, -.05, .08), (0, -.075, .29), .095, .030, (1, .8, 1)), ((-.095, .11, 0), (-.165, .32, 0), .080, .014, (1, 1, .6)), ((.095, .11, 0), (.165, .32, 0), .080, .014, (1, 1, .6)), ((-.12, -.05, 0), (-.20, -.12, 0), .06, .010), ((.12, -.05, 0), (.20, -.12, 0), .06, .010)], k=.014), sk, face(sk, more=pt, w=.0, y=9)); add(ball((0, -.062, .315), .026), 'ink'); J = .06 * mood
        if mood: add(soft([((0, -.12, .08), (0, -.135 - J, .22), .05, .018, (1, .5, 1))]), 'tongue')
        eye(.082, .035, .125, .050); return .13, .16
    if kind == 'bull':
        add(soft([((0, .02, -.01), None, .185, None, (1.05, .95, .9)), ((-.035, -.09, .10), (.035, -.09, .10), .108, .108, (1, .82, 1)), ((-.17, .06, 0), (-.25, .02, 0), .045, .015), ((.17, .06, 0), (.25, .02, 0), .045, .015), ((-.04, .17, .06), (.04, .15, .10), .05, .03)], k=.014), sk, face(sk, w=.075, y=-.135, smile=.35, open=o * .8, more=lambda p, n, m, s: (m.__setitem__(q := ((np.abs(p[:, 0]) - .05) / .022) ** 2 + ((p[:, 1] + .06) / .015) ** 2 < 1, M('ink')))))
        for q in (-1, 1): add(tube([(q * .13, .13, 0), (q * .22, .17, .01), (q * .285, .245, .03), (q * .275, .335, .05)], (.042, .038, .024, .004)), 'horn')
        a = np.linspace(pi * 1.05, pi * 1.95, 12); add(tube([(np.cos(t) * .034, -.085 + np.sin(t) * .045, .215) for t in a], .008, 7), 'gold'); eye(.085, .05, .135, .043); return .16, .17
    if kind == 'shark':
        add(soft([((0, .0, -.02), None, .17, None, (1.02, .95, 1)), ((0, .02, .08), (0, .055, .30), .125, .030, (1.05, .85, 1)), ((0, .14, -.06), (0, .33, -.14), .055, .010, (.45, 1, 1.3))], k=.018), sk, face(sk, 'cream', w=.115, y=-.045, smile=.35, open=.05 + o * .9, zmin=.0)); eye(.105, .055, .115, .038); return .15, .15
    raise KeyError(kind)
def hand(S, p, d, c, G, open, side, sc=1.):
    """a fist or an open hand at p that points towards d"""
    d = A(d, float); d /= np.linalg.norm(d); u = np.cross(d, [0, 0, 1.]); u /= np.linalg.norm(u) + 1e-9; f = np.cross(u, d); p = A(p, float); q = [(p, p + d * .055 * sc, .042 * sc, .052 * sc, 1)]
    if open: q += [(p + d * .07 * sc, p + d * (.16 - abs(i) * .02) * sc + u * i * .055 * sc + f * .015, .021 * sc, .024 * sc) for i in (-1, 0, 1)] + [(p + d * .02 * sc, p + d * .07 * sc + u * .095 * side * sc, .022 * sc, .024 * sc)]; S.add(soft(q, h=.0065, k=.007), c, G, None, True)
    else: S.add(soft([(p, p + d * .07 * sc, .055 * sc, .060 * sc)], h=.0065), c, G, None, True); S.add(soft([(p + d * (.045 + .0) * sc + u * i * .031 * sc + f * .045 * sc, p + d * .10 * sc + u * i * .031 * sc + f * .035 * sc, .020 * sc, .022 * sc) for i in (-1.5, -.5, .5, 1.5)], h=.0055, k=.003), c, G, None, True)
def hat(S, kind, y, r, G, c, seed):
    a = lambda m, q, paint=None, smooth=True, line=1.: S.add(m, q, G, paint, smooth, line)
    if kind == 'cap': H = T(0, y - .012, -.02, -.22); S.add(lathe([(0, r * .78), (r * .55, r * .70), (r * .92, r * .42), (r * 1.06, 0)], 40), c, G @ H, lambda p, n: (np.full(len(p), M(c), np.int16), (np.abs(np.arctan2(p[:, 0], p[:, 2])) < .5).astype(np.int32)), True); S.add(soft([((-r * .45, -.005, r * .95), (r * .45, -.005, r * .95), r * .55, None, (1, .10, 1.1))]), c, G @ H, None, True)
    if kind == 'beanie': a(soft([((0, y - .02, -.02), None, r * 1.06, None, (1, .98, 1))], fold=(.010, 26)), c, lambda p, n: (np.where(np.sin(p[:, 1] * 95) > .2, M(c), M('c_cream')).astype(np.int16), (np.sin(p[:, 1] * 95) > .2).astype(np.int32) + (p[:, 1] < y - .03) * 0)); a(soft([((0, y + r * 1.02, -.02), None, .05)], fold=(.014, 40)), 'c_cream')
    if kind in ('band', 'hachimaki'):
        q = 'c_' + ('cream' if kind == 'hachimaki' else 'red'); t = np.linspace(0, 2 * pi, 40); a(tube([(np.sin(i) * r * 1.13, y - .045 + .012 * np.cos(i), np.cos(i) * r * 1.10 - .01) for i in t], .025, 8), q, (lambda p, n: ((lambda k: (np.where(k, M('c_red'), M(q)).astype(np.int16), k.astype(np.int32)))((np.abs(p[:, 0]) < .022) & (p[:, 2] > 0)))) if kind == 'hachimaki' else None)
        a(soft([((r * .95, y - .04, -.06), (r * 1.55, y - .10, -.08), .028, .034, (1, 1, .3)), ((r * .95, y - .05, -.06), (r * 1.45, y - .19, -.05), .026, .030, (1, 1, .3))], h=.006, k=.004), q)
    if kind == 'kasa': S.add(lathe([(0, .17), (.06, .145), (.20, .075), (.36, -.03), (.35, -.045), (.2, .045), (0, .10)], 56), 'straw', G @ T(0, y + .01, 0, .06), lambda p, n: (np.where((np.abs(np.sin(np.arctan2(p[:, 0], p[:, 2]) * 17)) < .16) | (np.abs(np.hypot(p[:, 0], p[:, 2]) - .23) < .006), M('ink'), M('straw')).astype(np.int16), np.zeros(len(p), np.int32)), True)
    if kind == 'shades': [a(ball((q * .082, .035, .165), .062, (1.05, .72, .5)), 'ink', lambda p, n: (np.where(np.abs(p[:, 0] % .04 - .02 + p[:, 1] * .5 - .01) < .006, M('eyew'), M('ink')).astype(np.int16), np.zeros(len(p), np.int32))) for q in (-1, 1)]; a(tube([(-.05, .05, .20), (0, .058, .205), (.05, .05, .20)], .010, 6), 'ink')
def cloth(kind, c, c2, skin):
    """what is painted on the clothes"""
    def f(p, n):
        x, y, z = p.T; m = np.full(len(p), M(c), np.int16); s = np.zeros(len(p), np.int32); F = z > .02
        if kind == 'tank': q = F & (y > .30) & (np.abs(x) < .05 + (y - .30) * .55); m[q] = M(skin); s[q] = 1; b = y > .40 + .9 * np.maximum(0, .19 - np.abs(x)); 
        if kind == 'stripe': q = np.sin(y * 62) > .15; m[q] = M(c2); s[q] = 2
        if kind == 'jacket': q = F & (np.abs(x) < .025 + np.maximum(0, y - .1) * .24); m[q] = M(c2); s[q] = 1; b = F & (np.abs(np.abs(x) - (.055 + np.maximum(0, y - .1) * .30)) < .004); m[b] = M('ink')
        if kind == 'kimono': k = x - (y - .22) * .34; q = F & (y > .24) & (np.abs(x) < (y - .22) * .36); m[q] = M(skin); s[q] = 1; b = F & ~q & (np.abs(np.where(x > 0, x - (y - .22) * .36, -x - (y - .22) * .36)) < .040) & (y > .16); m[b] = M(c2); s[b] = 2; g = F & (y < .24) & (np.abs(x + (y - .24) * .5) < .024); m[g] = M(c2); s[g] = 2; o = y < .09; m[o] = M(c2); s[o] = 3; t = np.abs(y - .045) < .004; m[t] = M('ink')
        if kind == 'logo': q = F & (((x) / .10) ** 2 + ((y - .27) / .10) ** 2 < 1); m[q] = M(c2); s[q] = 1; e = F & (((np.abs(x) - .035) / .018) ** 2 + ((y - .29) / .034) ** 2 < 1); m[e] = M('ink')
        return m, s
    return f
def signpic(text, w, h, col):
    from PIL import ImageDraw, ImageFont
    im = Image.new('L', (900, int(900 * h / w)), 0); d = ImageDraw.Draw(im); z = 400
    while True:
        F = ImageFont.truetype(FONT, z); b = d.textbbox((0, 0), text, font=F)
        if b[2] - b[0] < 800 and b[3] - b[1] < im.height * .74: break
        z -= 6
    d.text((450 - (b[0] + b[2]) / 2, im.height / 2 - (b[1] + b[3]) / 2), text, fill=255, font=F); t = np.array(im) > 127
    def f(p, n): i = np.clip(((p[:, 0] / w + .5) * 900).astype(int), 0, 899); j = np.clip(((.5 - p[:, 1] / h) * im.height).astype(int), 0, im.height - 1); k = t[j, i] & (n[:, 2] > .5); return np.where(k, M(col), M('paper')).astype(np.int16), k.astype(np.int32)
    return f
FONT = os.environ.get('KRAKATO_TTF', '/tmp/krakato.ttf')

def person(o, mood):
    """o: kind, skin, coat, wear, c2, hat, pose (calm), up (cheering), seed, sign"""
    S = Scene(); R = np.random.default_rng(o['seed']); k = o['kind']; lean = R.uniform(-.06, .06); yaw = o.get('yaw', R.uniform(-.35, .35)) * (.7 if mood else 1); B = T(0, 0, 0, 0, yaw * .35, lean * (1.5 if mood else 1)); up = o['up'] if mood else o['pose']; fat = o.get('fat', 1.)
    # arms: elbow and hand for the right side of the picture, the left one is mirrored
    P = dict(rail=[((.38, .22, .06), (.28, .07, .26))] * 2, hips=[((.46, .26, -.02), (.29, .10, .12))] * 2, cross=[((.35, .22, .12), (-.10, .27, .28)), ((.35, .20, .12), (-.09, .21, .26))], chin=[((.29, .24, .14), (.10, .56, .22)), ((.30, .20, .10), (-.05, .24, .24))],
             up=[((.47, .64, .04), (.44, .98, .08))] * 2, one=[((.46, .68, .04), (.42, 1.06, .08)), ((.42, .30, .08), (.32, .50, .26))], fists=[((.45, .34, .06), (.40, .64, .18))] * 2, clap=[((.31, .34, .16), (.075, .60, .30))] * 2, shout=[((.42, .44, .12), (.33, .72, .20)), ((.44, .66, .04), (.40, 1.0, .06))], sign=[((.47, .66, .04), (.42, 1.02, .12))] * 2, lamp=[((.44, .56, .08), (.44, .84, .14)), ((.33, .22, .06), (.24, .07, .24))])[up]
    if o.get('flip'): P = P[::-1]
    P = [tuple(A(q) + (0, *R.uniform(-.03, .03, 2)) for q in p) for p in P]; openh = up in ('up', 'clap', 'shout') and R.random() < .8 or up == 'rail'
    if k == 'slime':
        g, gd = 'g_' + o['skin'], 'gd_' + o['skin']; hh = .80 + .05 * mood; x = lean * 1.2
        def goo(p, n):
            q = p[:, 1] < .36 + (ns(p, (9, 3, 9), o['seed']) - .5) * .42; m = np.where(q, M(gd), M(g)).astype(np.int16); s = q.astype(np.int32); u, v = np.abs(p[:, 0] - x), p[:, 1] - hh; F = p[:, 2] > 0
            e = F & ((((u - .078) * .84 - (v - .02) * .54) / .027) ** 2 + (((u - .078) * .54 + (v - .02) * .84) / .060) ** 2 < 1); m[e] = M('ink'); s[e] = 2
            if mood: w = F & (((p[:, 0] - x) / .075) ** 2 + ((v + .115) / .055) ** 2 < 1) & (v < -.075 - 0 * u); m[w] = M('mouth'); s[w] = 5
            return m, s
        q = [((0, -.05, 0), (0, .30, 0), .27 * fat, .22 * fat, (1.1, 1, .85)), ((0, .30, 0), (x, hh, .02), .20 * fat, .185), ((-.16, .44, 0), (.16, .44, 0), .13)] + [((R.uniform(-.24, .24), .10, .12), (R.uniform(-.26, .26), .02, .17), .06, .04) for _ in range(4)]
        S.add(soft(q, k=.03), g, B, goo, True, seed=o['seed'] % 9)
        for i, (e, h) in enumerate(P):
            f = A((1, 1, 1)) if i == 0 else A((-1, 1, 1)); s, e, h = A((.21, .46, .02)) * f, e * f, h * f; S.add(soft([(s, e, .085, .07), (e, h, .07, .075), (h, h + (h - e) * .22, .095, .10), (h, h + A((0, -.12, .02)), .05, .022)] + [(e, e + A((0, -.13, 0)), .05, .02)], k=.022), g, B, None, True, seed=o['seed'] % 9 + i)
        G = B @ T(x, hh, .0); hy, hr = .11, .185
    else:
        sk, c, c2 = 's_' + o['skin'], 'c_' + o['coat'], 'c_' + o['c2']; w = o['wear']; kim = w == 'kimono'
        S.add(soft([((0, -.05, 0), (0, .33, .01), .215 * fat, .225 * fat, (1.15, 1, .80)), ((-.20, .44, 0), (.20, .44, 0), .10, .10)], k=.03, fold=(.020, 9)), c, B, cloth(w, c, c2, sk), True, seed=o['seed'] % 9); S.add(soft([((0, .45, 0), (0, .64, .02), .12, .10)]), sk, B, None, True)
        if w == 'jacket' or w == 'hood': S.add(soft([((-.11, .55, -.02), (0, .50, .10), .055, .045), ((.11, .55, -.02), (0, .50, .10), .055, .045), ((-.11, .57, -.05), (.11, .57, -.05), .065)], k=.012), c if w == 'hood' else c2, B, None, True)
        if w == 'scarf': S.add(soft([((-.10, .57, .02), (.10, .57, .02), .065, .065, (1.15, 1, 1.35)), ((.07, .55, .13), (.10, .28, .19), .045, .055, (1, 1, .5))], k=.012, fold=(.012, 22)), c2, B, lambda p, n: (np.where(np.sin(p[:, 1] * 80 + p[:, 0] * 40) > .3, M('c_cream'), M(c2)).astype(np.int16), (np.sin(p[:, 1] * 80 + p[:, 0] * 40) > .3).astype(np.int32)), True)
        for i, (e, h) in enumerate(P):
            f = A((1, 1, 1)) if i == 0 else A((-1, 1, 1)); s, e, h = A((.255, .455, .0)) * f, e * f, h * f; d = h - e
            if kim: S.add(soft([(s, e, .095, .115), (e, e + d * .35, .115, .12), (e, e + A((0, -.15, 0)) + d * .1, .09, .10, (1, 1, .55))], k=.022, fold=(.016, 11)), c, B, lambda p, n: (np.where(np.linalg.norm(p - e - d * .52, axis=1) < .115, M(c2), M(c)).astype(np.int16), (np.linalg.norm(p - e - d * .52, axis=1) < .115).astype(np.int32)), True); S.add(soft([(e, h, .05, .042)]), sk, B, None, True)
            elif w in ('tank',): S.add(soft([(s, s, .088, .088), (s, e, .080, .062), (s * .45 + e * .55, None, .080), (e, h, .064, .044)], k=.018), sk, B, None, True)
            elif w in ('jacket', 'hood'): S.add(soft([(s, e, .090, .078), (e, e + d * .92, .078, .058)], k=.018, fold=(.018, 12)), c, B, None, True); S.add(soft([(e + d * .84, e + d * .94, .062)]), c2, B, None, True)
            else: S.add(soft([(s, s + (e - s) * .72, .092, .092)], fold=(.014, 12)), c, B, cloth(w if w == 'stripe' else 'x', c, c2, sk), True); S.add(soft([(s + (e - s) * .5, e, .068, .058), (e, h, .060, .042)], k=.016), sk, B, None, True)
            gl = o.get('gloves') and mood
            if gl: S.add(soft([(h, h + d / np.linalg.norm(d) * .10, .075, .10), (h + A((-.06 * f[0], .04, .05)), h + A((-.05 * f[0], .10, .07)), .04)], k=.015), 'c_red', B, None, True); S.add(soft([(h - d * .10, h, .058, .062)]), 'c_cream', B, None, True)
            else: hand(S, h, d if up != 'rail' else (0, -.35, 1), sk, B, openh and not o.get('sign'), -f[0], 1.12)
        G = B @ T(0, .785, .04, (-.16 if mood else .06), yaw, lean * 2, 1.30); hy, hr = head(S, k, o['skin'], G, mood, o['seed'], o.get('eyes', 'eye'))
    if o.get('hat'): hat(S, o['hat'], hy, hr, G, 'c_' + o.get('hc', 'red'), o['seed'])
    if o.get('sign') and mood: S.add(box(0, 0, 0, .98, .44, .02), 'paper', B @ T(0, 1.34, .10, -.08, 0, lean), signpic(o['sign'], .98, .44, o.get('sc', 'c_red')), False, 1.25)
    if o.get('lamp'):
        h = P[0][1] * A((1, 1, 1)); top = h + A((.10, .40, .06)); S.add(tube([h - A((.03, .25, 0)), h, top], .012, 6), 's_dkbrown', B, None, True); q = pal('lamp', '#f7cf6a', '#b0562e', '#e58a3c', '#fff0b4', hk=.75) if 'lamp' not in NAMES else 'lamp'; L = top + A((.0, -.16, .02)); S.add(lathe([(.03, .15), (.075, .13), (.11, .06), (.115, 0), (.11, -.06), (.075, -.13), (.03, -.15)], 30), q, B @ T(*L), lambda p, n: (np.where(np.abs(p[:, 1]) > .125, M('ink'), np.where(np.abs(np.sin(p[:, 1] * 75)) < .13, M('beak'), M(q))).astype(np.int16), (np.abs(p[:, 1]) > .125).astype(np.int32)), True, shade=.25)
    if o.get('fan') and mood: h = P[0][1]; c_ = B @ T(*(h + A((.03, .24, .06))), .1, 0, -.15); S.add(lathe([(0, .008), (.15, .008), (.15, -.008), (0, -.008)], 36), 'paper', c_ @ T(rx=pi / 2), lambda p, n: ((lambda q: (np.where(q, M('c_red'), M('paper')).astype(np.int16), q.astype(np.int32)))(np.hypot(p[:, 0], p[:, 2]) < .075)), False); S.add(cyl(h, h + A((.03, .12, .06)), .012), 's_dkbrown', B, None, True)
    return S

def cast(place):
    K = lambda kind, skin, coat='rust', wear='tee', c2='cream', hat=None, pose='rail', up='up', **o: dict(kind=kind, skin=skin, coat=coat, wear=wear, c2=c2, hat=hat, pose=pose, up=up, **o)
    if place == 'ring': L = [
        K('frog', 'green', 'rust', 'tank', pose='rail', up='up'), K('slime', 'blue', pose='hips', up='up'), K('bear', 'brown', 'navy', 'jacket', 'cream', 'cap', 'cross', 'one', hc='red', fat=1.12), K('cat', 'orange', 'teal', 'stripe', 'cream', None, 'chin', 'shout'), K('croc', 'olive', 'plum', 'hood', 'mustard', None, 'rail', 'fists', yaw=.62),
        K('rabbit', 'white', 'mustard', 'logo', 'cream', None, 'rail', 'up'), K('bird', 'yellow', 'rust', 'jacket', 'navy', None, 'hips', 'up', yaw=-.45), K('pig', 'pink', 'olive', 'stripe', 'cream', 'cap', 'rail', 'clap', hc='navy', fat=1.12), K('slime', 'purple', pose='rail', up='one', hat='cap', hc='mustard'), K('shark', 'blue', 'cream', 'tank', 'navy', None, 'cross', 'fists', yaw=.4),
        K('fox', 'orange', 'navy', 'hood', 'cream', None, 'rail', 'one', yaw=-.45), K('bull', 'dkbrown', 'cream', 'tank', 'rust', None, 'cross', 'fists', fat=1.2), K('owl', 'brown', 'teal', 'scarf', 'red', None, 'rail', 'up'), K('frog', 'orange', 'navy', 'scarf', 'mustard', None, 'hips', 'shout'), K('slime', 'green', pose='rail', up='sign', sign='GLUB!', sc='s_green'),
        K('cat', 'grey', 'rust', 'jacket', 'cream', None, 'cross', 'up', eyes='white'), K('panda', 'white', 'red', 'tank', 'cream', None, 'rail', 'sign', sign='KRAK!'), K('frog', 'teal', 'mustard', 'tank', 'cream', None, 'rail', 'one', gloves=True), K('rabbit', 'grey', 'plum', 'scarf', 'mustard', None, 'chin', 'sign', sign='QUIBBO', sc='c_teal'), K('slime', 'amber', pose='hips', up='fists')]
    else: L = [
        K('frog', 'green', 'navy', 'kimono', 'cream', 'kasa', 'rail', 'one'), K('cat', 'white', 'rust', 'kimono', 'mustard', None, 'cross', 'up'), K('fox', 'orange', 'cream', 'kimono', 'red', None, 'rail', 'lamp', lamp=True, yaw=-.4), K('bear', 'dkbrown', 'teal', 'kimono', 'cream', 'hachimaki', 'cross', 'fists', fat=1.12), K('slime', 'green', pose='rail', up='up', hat='kasa'),
        K('rabbit', 'white', 'plum', 'kimono', 'cream', None, 'rail', 'one', fan=True), K('owl', 'brown', 'mustard', 'kimono', 'navy', None, 'chin', 'clap'), K('pig', 'pink', 'navy', 'kimono', 'red', 'hachimaki', 'hips', 'up', fat=1.1), K('panda', 'white', 'rust', 'kimono', 'cream', None, 'rail', 'lamp', lamp=True), K('bird', 'white', 'red', 'kimono', 'mustard', None, 'hips', 'up', yaw=.45),
        K('croc', 'green', 'cream', 'kimono', 'navy', 'kasa', 'cross', 'fists', yaw=.55), K('slime', 'purple', pose='hips', up='one', hat='hachimaki'), K('cat', 'orange', 'olive', 'kimono', 'cream', None, 'rail', 'shout', fan=False), K('frog', 'olive', 'rust', 'kimono', 'mustard', None, 'rail', 'up'), K('fox', 'white', 'navy', 'kimono', 'mustard', 'kasa', 'cross', 'one', yaw=.4),
        K('rabbit', 'brown', 'teal', 'kimono', 'mustard', None, 'rail', 'lamp', lamp=True), K('bull', 'dkbrown', 'black', 'kimono', 'red', None, 'cross', 'fists', fat=1.15), K('slime', 'pink', pose='rail', up='up'), K('shark', 'blue', 'cream', 'kimono', 'rust', 'hachimaki', 'hips', 'one', yaw=-.4), K('owl', 'grey', 'plum', 'kimono', 'cream', 'kasa', 'rail', 'one', fan=True)]
    for i, o in enumerate(L): o['seed'] = i * 7 + (3 if place == 'ring' else 60)
    return L
W, H, PX, CX = 1.44, 1.80, 264, 10                          # one picture: metres, dots per metre, pictures in a row
def one(a): place, i, mood = a; CHILD[0] = True; return i, mood, (np.clip(draw(person(cast(place)[i], mood), -W / 2, W / 2, -.08, H - .08, PX, zp=0, cam=(0, 1.1, 11), line=.0098, jobs=1, wob=.8), 0, 1) * 255 + .5).astype(np.uint8)
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    place = sys.argv[1]; L = cast(place); some = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else range(len(L)); job = [(place, i, m) for i in some for m in (0, 1)]; w, h = round(W * PX), round(H * PX); rows = -(-len(job) // CX); sheet = np.zeros((rows * h, min(CX, len(job)) * w, 4), np.uint8); sheet[..., :3] = (INK * 255).astype(np.uint8)
    with ProcessPoolExecutor(4, mp_context=get_context('spawn')) as p:
        for n, (i, m, im) in enumerate(p.map(one, job)): y, x = n // CX * h, n % CX * w; sheet[y:y + h, x:x + w] = im
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), '../img', f'{place}-crowd.webp'); save(sheet.astype(np.float32) / 255, out)
