"""Makes a person out of the CC0 body data: shape, skeleton, skin weights, and clothes that fit. Only numpy.
Metres, Y up, the person looks to +Z, feet on y = 0. +X is the person's left side."""
import numpy as np

from packs import catalog, pack

CAT = catalog()
BM, BA = pack('base.pack')
TM, TA = pack('targets.pack')
SLIDER = {s['id']: s['targets'] for g in CAT['sliders'] for s in g['sliders']}

# ---- the skeleton of the game: name -> (parent, joint where it starts). Everything else in the data hangs on the next bone up
BONES = {'hips': (None, 'root'), 'spine': ('hips', 'spine04'), 'chest': ('spine', 'spine02'), 'neck': ('chest', 'neck01'), 'head': ('neck', 'head'), 'jaw': ('head', 'jaw')}
ALIAS = {'root': 'hips', 'spine05': 'hips', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest', 'neck01': 'neck', 'neck02': 'neck', 'neck03': 'neck', 'head': 'head', 'jaw': 'jaw'}
for S in 'LR':
    BONES.update({'clav' + S: ('chest', 'clavicle.' + S), 'arm' + S: ('clav' + S, 'upperarm01.' + S), 'fore' + S: ('arm' + S, 'lowerarm01.' + S), 'twist' + S: ('fore' + S, 'lowerarm02.' + S), 'hand' + S: ('twist' + S, 'wrist.' + S),
                  'leg' + S: ('hips', 'upperleg01.' + S), 'shin' + S: ('leg' + S, 'lowerleg01.' + S), 'foot' + S: ('shin' + S, 'foot.' + S), 'toe' + S: ('foot' + S, 'toe1-1.' + S)})
    ALIAS.update({'clavicle.' + S: 'clav' + S, 'shoulder01.' + S: 'clav' + S, 'upperarm01.' + S: 'arm' + S, 'upperarm02.' + S: 'arm' + S, 'lowerarm01.' + S: 'fore' + S, 'lowerarm02.' + S: 'twist' + S, 'wrist.' + S: 'hand' + S,
                  'pelvis.' + S: 'hips', 'upperleg01.' + S: 'leg' + S, 'upperleg02.' + S: 'leg' + S, 'lowerleg01.' + S: 'shin' + S, 'lowerleg02.' + S: 'shin' + S, 'foot.' + S: 'foot' + S})
    for k in (1, 2, 3):
        BONES[f'thumb{k}{S}'] = (f'thumb{k - 1}{S}' if k > 1 else 'hand' + S, f'finger1-{k}.{S}')
        BONES[f'fing{k}{S}'] = (f'fing{k - 1}{S}' if k > 1 else 'hand' + S, None)      # the four fingers bend together
        ALIAS[f'finger1-{k}.{S}'] = f'thumb{k}{S}'
        for f in (2, 3, 4, 5):
            ALIAS[f'finger{f}-{k}.{S}'] = f'fing{k}{S}'
    for t in range(1, 6):
        ALIAS[f'toe{t}-1.{S}'] = 'toe' + S
NAMES = list(BONES)


def _targets():
    out = {}
    idx = TA['idx']
    d = [(TA[a + 'lo'].astype('u2') | (TA[a + 'hi'].astype('u2') << 8)) for a in 'xyz']
    for n, (o, c, q) in TM['targets'].items():
        out[n] = (o, c, q)
    return out, idx, d


TG, TI, TD = _targets()


def add_target(v, name, k):
    if name not in TG:
        raise KeyError('no target ' + name)
    o, c, q = TG[name]
    i = np.cumsum(TI[o:o + c].astype('i8'))
    for a in range(3):
        v[i, a] += np.cumsum(TD[a][o:o + c], dtype='u2').astype('i2') * (q * k)


def three(x, a, b, c):
    return [(n, w) for n, w in ((a, max(0, 1 - 2 * x)), (b, 1 - abs(2 * x - 1)), (c, max(0, 2 * x - 1))) if w > 1e-5]


class Human:
    """p: sex 'male'/'female', race {caucasian, asian, african}, muscle, weight, height, proportions 0..1 (.5 is average), old 0..1, mods {slider: -1..1}"""

    def __init__(s, sex='male', race=None, muscle=.5, weight=.5, height=.5, proportions=.5, old=0, cup=.5, firm=.5, mods=None, **_):
        v = BA['positions'].reshape(-1, 3).astype('f8').copy()
        race = race or {'caucasian': 1}
        t = sum(race.values())
        for age, aw in (('young', 1 - old), ('old', old)):
            if aw < 1e-5:
                continue
            for r, w in race.items():
                add_target(v, f'macrodetails/{r}-{sex}-{age}', aw * w / t)
            for m, mw in three(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'):
                for g, gw in three(weight, 'minweight', 'averageweight', 'maxweight'):
                    k, base = aw * mw * gw, f'{sex}-{age}-{m}-{g}'
                    add_target(v, 'macrodetails/universal-' + base, k)
                    h, q = height * 2 - 1, proportions * 2 - 1
                    if h:
                        add_target(v, f'macrodetails/height/{base}-{"min" if h < 0 else "max"}height', k * abs(h))
                    if q:
                        add_target(v, f'macrodetails/proportions/{base}-{"uncommon" if q < 0 else "ideal"}proportions', k * abs(q))
                    if sex == 'female':
                        for c, cw in three(cup, 'mincup', 'averagecup', 'maxcup'):
                            for f, fw in three(firm, 'minfirmness', 'averagefirmness', 'maxfirmness'):
                                if (c, f) != ('averagecup', 'averagefirmness') and f'breast/{base}-{c}-{f}' in TG:
                                    add_target(v, f'breast/{base}-{c}-{f}', k * cw * fw)
        for sl, x in (mods or {}).items():
            for lo, hi in SLIDER[sl]:
                n = lo if x < 0 else hi
                if n:
                    add_target(v, n, abs(x))
        s.raw = v
        body = v[BA['regions'] != 255] if (BA['regions'] == 255).any() else v
        s.floor = v[np.unique(BA['faceVerts'])][:, 1].min()
        s.J = {n: v[i].mean(0) for n, i in BM['joints'].items()}
        s.height = (v[np.unique(BA['faceVerts'])][:, 1].max() - s.floor) * .1
        # weights on our bones
        par = {b['name']: b['parent'] for b in BM['bones']}
        s.head_of = {b['name']: s.J[b['head']] for b in BM['bones']}
        s.tail_of = {b['name']: s.J[b['tail']] for b in BM['bones']}

        def up(n):
            while n not in ALIAS:
                n = par[n]
            return NAMES.index(ALIAS[n])
        to = np.array([up(b['name']) for b in BM['bones']])
        W = np.zeros((len(v), len(NAMES)), 'f4')
        rows = np.repeat(np.arange(len(v)), np.diff(BA['wOff']))
        np.add.at(W, (rows, to[BA['wBone']]), BA['wVal'])
        s.W = W / np.maximum(W.sum(1, keepdims=True), 1e-6)

    def m(s, p):
        """from the data's units to metres, feet on the ground"""
        return (np.asarray(p) - (0, s.floor, 0)) * .1

    def bones(s):
        out = {}
        for n, (p, j) in BONES.items():
            if j:
                h = s.head_of[j]
            else:
                h = np.mean([s.head_of[f'finger{f}-{n[4]}.{n[5]}'] for f in (2, 3, 4, 5)], 0)
            out[n] = s.m(h)
        tips = {S: s.m(np.mean([s.tail_of[f'finger{f}-3.{S}'] for f in (2, 3, 4, 5)], 0)) for S in 'LR'}
        return out, tips

    def body(s, hide=()):
        f = BA['faceVerts'].reshape(-1, 4)
        u = BA['faceUVs'].reshape(-1, 4)
        if len(hide):
            keep = ~np.isin(f, np.asarray(list(hide))).any(1)
            f, u = f[keep], u[keep]
        return dict(v=s.m(s.raw), f=f, u=u, uv=BA['uvs'].reshape(-1, 2), w=s.W)

    def proxy(s, file):
        m, a = pack(file)
        r = a['refs'].reshape(-1, 3)
        w = a['weights'].reshape(-1, 3)
        k = np.ones(3)
        for i, q in enumerate(m['scale']):
            if q:
                k[i] = abs(s.raw[q[0], i] - s.raw[q[1], i]) / q[2]
        v = (s.raw[r] * w[..., None]).sum(1) + a['offsets'].reshape(-1, 3) * k
        W = (s.W[r] * np.clip(w, 0, None)[..., None]).sum(1)
        W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
        n = a['faceSizes'] if 'faceSizes' in a else np.full(len(a['faceVerts']) // 4, 4)
        cut = np.cumsum(n)[:-1]
        fv, fu = np.split(a['faceVerts'], cut), np.split(a['faceUVs'], cut)
        return dict(v=s.m(v), f=fv, u=fu, uv=a['uvs'].reshape(-1, 2), w=W, hide=set(a['deleteVerts'].tolist()), mat=m.get('material') or {})


def item(kind, id):
    return next(i for i in CAT[kind] if i['id'] == id)
