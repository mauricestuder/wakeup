"""Writes skinned GLB files straight from numpy. Joints have no rotation of their own, so the game can turn them freely."""
import io
import json
import struct

import numpy as np
from PIL import Image


class Glb:
    def __init__(s):
        s.j = dict(asset=dict(version='2.0', generator='knuckle city'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], textures=[], images=[], samplers=[dict(wrapS=10497, wrapT=10497)], accessors=[], bufferViews=[], buffers=[], skins=[])
        s.b, s.imgs = bytearray(), {}

    def view(s, data, target=None):
        while len(s.b) % 4:
            s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(data))
        if target:
            v['target'] = target
        s.b += data
        s.j['bufferViews'].append(v)
        return len(s.j['bufferViews']) - 1

    def acc(s, a, kind, norm=False, target=None, mm=False):
        ct = {'f4': 5126, 'u4': 5125, 'u2': 5123, 'u1': 5121, 'i1': 5120, 'i2': 5122}[a.dtype.str[1:]]
        d = dict(bufferView=s.view(a.tobytes(), target), componentType=ct, count=len(a), type=kind)
        if norm:
            d['normalized'] = True
        if mm:
            d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        s.j['accessors'].append(d)
        return len(s.j['accessors']) - 1

    def sparse(s, d, n):
        """offsets of a face shape: only the points that move are kept"""
        i = np.flatnonzero(np.abs(d).max(1) > 5e-5)
        if not len(i):
            i = np.array([0])
        v = d[i].astype('f4')
        s.j['accessors'].append(dict(componentType=5126, count=n, type='VEC3', min=np.minimum(v.min(0), 0).tolist(), max=np.maximum(v.max(0), 0).tolist(),
                                     sparse=dict(count=len(i), indices=dict(bufferView=s.view(i.astype('u2' if n < 65536 else 'u4').tobytes()), componentType=5123 if n < 65536 else 5125), values=dict(bufferView=s.view(v.tobytes())))))
        return len(s.j['accessors']) - 1

    def image(s, im, q=86):
        k = id(im)
        if k not in s.imgs:
            f = io.BytesIO()
            im.save(f, 'WEBP', quality=q, method=5)
            s.j['images'].append(dict(bufferView=s.view(f.getvalue()), mimeType='image/webp'))
            s.j['textures'].append(dict(source=len(s.j['images']) - 1, sampler=0))
            s.imgs[k] = (len(s.j['textures']) - 1, im)
        return s.imgs[k][0]

    def material(s, name, map=None, normal=None, rough=.8, color=(1, 1, 1), alpha=None, double=False, metal=0):
        m = dict(name=name, pbrMetallicRoughness=dict(roughnessFactor=rough, metallicFactor=metal, baseColorFactor=[*color, 1]))
        if map is not None:
            m['pbrMetallicRoughness']['baseColorTexture'] = dict(index=s.image(map))
        if normal is not None:
            m['normalTexture'] = dict(index=s.image(normal, 90))
        if alpha == 'mask':
            m.update(alphaMode='MASK', alphaCutoff=.4)
        elif alpha == 'blend':
            m.update(alphaMode='BLEND')
        if double:
            m['doubleSided'] = True
        s.j['materials'].append(m)
        return len(s.j['materials']) - 1

    def save(s, path, extras):
        s.j['scenes'][0]['extras'] = extras
        while len(s.b) % 4:
            s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]
        s.j = {k: v for k, v in s.j.items() if v != []}
        h = json.dumps(s.j, separators=(',', ':')).encode()
        h += b' ' * (-len(h) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(h) + len(s.b), len(h), 0x4E4F534A) + h + struct.pack('<II', len(s.b), 0x004E4942) + s.b)
        return 28 + len(h) + len(s.b)
