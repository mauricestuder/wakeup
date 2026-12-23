"""python build.py nico yara ... : writes ../models/<name>.glb from people.json. See build.sh"""
import json
import os
import sys

import numpy as np
from PIL import Image

import clothes
from glb import Glb
from human import BONES, CAT, NAMES, Human, add_target, item
from packs import DATA

HERE = os.path.dirname(os.path.abspath(__file__))
U = 'expression/units/caucasian/'
# the faces a fighter can make
FACES = {'hurt': {'eye-left-closure': .8, 'eye-right-closure': .8, 'eyebrows-left-down': .9, 'eyebrows-right-down': .9, 'mouth-retraction': .7, 'nose-compression': .8, 'mouth-part-later': .8},
         'angry': {'eyebrows-left-down': 1, 'eyebrows-right-down': 1, 'nose-compression': .5, 'eye-left-slit': .4, 'eye-right-slit': .4, 'mouth-compression': .4},
         'blink': {'eye-left-closure': 1, 'eye-right-closure': 1}}


def tex(name, size, box=None):
    im = Image.open(os.path.join(DATA, 'textures', name))
    im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') and name.endswith('png') else 'RGB')
    return im.resize((size, size), Image.LANCZOS) if im.size != (size, size) else im


def tint(im, hexc, k=1.0):
    """multiplies a picture with a colour"""
    c = np.array([int(hexc[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    a = np.asarray(im).astype('f4')
    a[..., :3] *= 1 + (c - 1) * k
    return Image.fromarray(a.clip(0, 255).astype('u1'), im.mode)


def normals(v, tri):
    n = np.zeros_like(v)
    c = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    for i in range(3):
        np.add.at(n, tri[:, i], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def tris(p):
    """corner lists (point, uv) as triangles"""
    F, T = [], []
    if isinstance(p['f'], np.ndarray):
        f, u = p['f'].astype('i8'), p['u'].astype('i8')
        F = [f[:, [0, 1, 2]], f[:, [0, 2, 3]]]
        T = [u[:, [0, 1, 2]], u[:, [0, 2, 3]]]
        F, T = np.concatenate(F), np.concatenate(T)
    else:
        for f, u in zip(p['f'], p['u']):
            for k in range(1, len(f) - 1):
                F.append((f[0], f[k], f[k + 1])), T.append((u[0], u[k], u[k + 1]))
        F, T = np.array(F, 'i8'), np.array(T, 'i8')
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    return F[ok], T[ok]


def add_part(g, name, p, mat, skin, morphs=None):
    F, T = tris(p)
    n = p['n'] if 'n' in p else normals(p['v'], F)
    key = np.stack([F.ravel(), T.ravel()], 1)
    uq, inv = np.unique(key, axis=0, return_inverse=True)
    v, uv, w, n = p['v'][uq[:, 0]], p['uv'][uq[:, 1]], p['w'][uq[:, 0]], n[uq[:, 0]]
    top = np.argsort(-w, 1)[:, :4]
    ww = np.take_along_axis(w, top, 1)
    ww /= ww.sum(1, keepdims=True)
    q = np.round(ww * 255).astype('i4')
    q[:, 0] += 255 - q.sum(1)
    uv = np.stack([uv[:, 0], 1 - uv[:, 1]], 1)
    at = dict(POSITION=g.acc(v.astype('f4'), 'VEC3', target=34962, mm=True),
              NORMAL=g.acc(np.concatenate([np.round(n * 127), np.zeros((len(n), 1))], 1).astype('i1')[:, :4].copy(), 'VEC3', True, 34962),
              TEXCOORD_0=g.acc(uv.astype('f4'), 'VEC2', target=34962), JOINTS_0=g.acc(top.astype('u1'), 'VEC4', target=34962), WEIGHTS_0=g.acc(q.astype('u1'), 'VEC4', True, 34962))
    g.j['bufferViews'][g.j['accessors'][at['NORMAL']]['bufferView']]['byteStride'] = 4
    ix = inv.reshape(-1)
    pr = dict(attributes=at, indices=g.acc(ix.astype('u2' if len(v) < 65536 else 'u4'), 'SCALAR', target=34963), material=mat)
    me = dict(name=name, primitives=[pr])
    if morphs:
        pr['targets'] = [dict(POSITION=g.sparse((m - p['v'])[uq[:, 0]], len(v))) for m in morphs.values()]
        me.update(weights=[0] * len(morphs), extras=dict(targetNames=list(morphs)))
    g.j['meshes'].append(me)
    g.j['nodes'].append(dict(name=name, mesh=len(g.j['meshes']) - 1, skin=0))
    g.j['scenes'][0]['nodes'].append(len(g.j['nodes']) - 1)
    return len(ix) // 3


def build(name, sp, out=None):
    h = Human(**sp['body'])
    faces = {}
    for f, us in FACES.items():
        q = Human(**sp['body'])
        for u, k in us.items():
            add_target(q.raw, U + u, k)
        q.floor = h.floor
        faces[f] = q
    g, B, tips, n = Glb(), *h.bones(), 0
    for b in NAMES:
        par = BONES[b][0]
        g.j['nodes'].append(dict(name=b, translation=(B[b] - (B[par] if par else 0)).tolist(), children=[]))
        if par:
            g.j['nodes'][NAMES.index(par)]['children'].append(NAMES.index(b))
    for q in g.j['nodes']:
        if not q['children']:
            del q['children']
    g.j['scenes'][0]['nodes'].append(0)
    ib = np.tile(np.eye(4, dtype='f4'), (len(NAMES), 1, 1))
    ib[:, 3, :3] = [-B[b] for b in NAMES]
    g.j['skins'] = [dict(joints=list(range(len(NAMES))), skeleton=0, inverseBindMatrices=g.acc(ib.reshape(-1, 16), 'MAT4'))]

    S = sp.get('size', 1024)
    skin = tex(item('skins', sp['skin'])['material']['bare' if sp.get('bare') else 'diffuse'], S)
    if sp.get('tone'):
        skin = tint(skin, sp['tone'])
    hide, body = set(), h.body()
    parts = []
    for kind, id, *o in sp.get('wear', []):
        o = o[0] if o else {}
        if kind == 'cut':                       # made out of the body itself: shorts, wraps, belts
            parts += clothes.make(id, h, body, o)
            hide |= parts[-1][1].get('hide', set())
            continue
        it = item(kind, id)
        p = h.proxy(it['file'])
        m = it['material']
        gone = p['hide']
        if kind == 'shoes':                     # the ankle stays: not every trouser leg is long enough to cover it
            top = p['v'][:, 1].max() - .02
            gone = {i for i in gone if h.m(h.raw[i])[1] < top}
        if o.get('cut'):                        # shorter: a robe becomes a jacket
            y = o['cut'] * h.height
            p = clothes.drop(p, dict(below=y))
            gone = {i for i in gone if h.m(h.raw[i])[1] > y + .12}
        if o.get('low'):                        # shoes without the sock
            p = clothes.drop(p, dict(above=o['low']))
        hide |= gone
        t = tex(m[o.get('tex', 'diffuse')], o.get('size', S))
        if o.get('color'):
            t = tint(t, o['color'])
        if o.get('belt'):
            t = clothes.dye_belt(t, h.proxy(it['file']), h, o['belt'])
        if o.get('puff'):
            p['v'] = p['v'] + normals(p['v'], tris(p)[0]) * o['puff']
        if o.get('wide'):
            p = clothes.widen(p, h, o['wide'], .1)
        nm = tex(m['normal'], 512) if m.get('normal') else None
        parts.append((it['id'], p, dict(map=t, normal=nm, rough=o.get('rough', m['roughness']), double=m['doubleSided'])))
    skin = clothes.ink(skin, body, h, sp.get('ink', []))
    # skin that nobody can see is left out
    b = h.body(hide)
    n += add_part(g, 'skin', b, g.material('skin', skin, rough=.55), 0, {k: q.body()['v'] for k, q in faces.items()})
    for k, p, m in parts:
        n += add_part(g, k, p, g.material('cloth_' + k, **m), 0)
    e = h.proxy(CAT['eyeMesh'])                 # without the clear layer in front
    k = [i for i, q in enumerate(e['u']) if not (e['uv'][q][:, 0].mean() > .86 and e['uv'][q][:, 1].mean() < .14)]
    e['f'], e['u'] = [e['f'][i] for i in k], [e['u'][i] for i in k]
    n += add_part(g, 'eyes', e, g.material('eyes', tex(item('eyes', sp.get('eyes', 'brown'))['material']['diffuse'], 256).convert('RGB'), rough=.12), 0)
    t = CAT['teeth'][0]
    n += add_part(g, 'teeth', h.proxy(t['file']), g.material('teeth', tex(t['material']['diffuse'], 256).convert('RGB'), rough=.4), 0)
    for kind, key in (('eyebrows', 'brows'), ('eyelashes', 'lashes')):
        it = item(kind, sp.get(key, {'brows': 'eyebrow001', 'lashes': 'eyelashes01'}[key]))
        im = tex(it['material']['diffuse'], 256)
        if key == 'brows' and sp.get('browc'):
            im = tint(im, sp['browc'])
        n += add_part(g, key, h.proxy(it['file']), g.material(key, im, rough=.9, alpha='blend', double=True), 0, {k: q.proxy(it['file'])['v'] for k, q in faces.items()})
    if sp.get('hair'):
        it = item('hair', sp['hair'][0])
        o = sp['hair'][1] if len(sp['hair']) > 1 else {}
        im = tex(it['material'][o.get('tex', 'diffuse')], 1024 if S > 1024 else 512)
        if o.get('color'):
            im = tint(im, o['color'])
        n += add_part(g, 'hair', h.proxy(it['file']), g.material('hair', im, rough=.6, alpha='mask', double=True), 0)
    path = out or os.path.join(HERE, '..', 'models', name + '.glb')
    size = g.save(path, dict(height=round(float(h.height), 4), tips={k: (tips[k] - B['fing1' + k]).round(4).tolist() for k in tips},
                             knuckles={k: (h.m(h.head_of['finger5-1.' + k]) - h.m(h.head_of['finger2-1.' + k])).round(4).tolist() for k in tips}))
    print(f'{name}: {h.height:.2f} m, {n} triangles, {size / 1024:.0f} KB')


if __name__ == '__main__':
    P = json.load(open(os.path.join(HERE, 'people.json')))
    for k in sys.argv[1:] or P:
        build(k, P[k])
