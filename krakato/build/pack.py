"""Writes a figure as one small file: a JSON head and then plain numbers. js/figure.js reads it."""
import json
import struct

import numpy as np


class Figure:
    def __init__(s, height, bones, line):
        s.head = dict(height=height, bones=bones, line=line)
        s.names = list(bones)
        s.v, s.n, s.t, s.i, s.w, s.a, s.count = [], [], [], [], [], [], 0

    def add(s, mesh, weights, part, a=None, ao=None, width=1.0):
        """weights: {bone: numbers}. part: which paint. a: one free number per point"""
        v, n, t = mesh
        m = len(v)
        W = np.zeros((m, len(s.names)), 'f4')
        for k, x in weights.items():
            W[:, s.names.index(k)] += x
        i = np.argsort(-W, 1)[:, :4]
        w = np.take_along_axis(W, i, 1)
        w /= w.sum(1, keepdims=True)
        one = lambda x, d: np.full(m, d, 'f4') if x is None else np.broadcast_to(np.asarray(x, 'f4'), (m,))
        s.v.append(v), s.n.append(n), s.t.append(t + s.count), s.i.append(i.astype('u1')), s.w.append(w)
        s.a.append(np.stack([one(a, 0), one(ao, 1), one(width, 1), np.full(m, part, 'f4')], 1))
        s.count += m

    def save(s, path):
        v, n, t, i, w, a = [np.concatenate(x) for x in (s.v, s.n, s.t, s.i, s.w, s.a)]
        lo, hi = v.min(0), v.max(0)
        w8 = np.round(w * 255).astype(int)
        w8[:, 0] += 255 - w8.sum(1)
        cols = dict(position=(np.round((v - lo) / (hi - lo) * 65535).astype('u2'), 3, 'u2'), normal=(np.round(n * 32767).astype('i2'), 3, 'i2'), bi=(i, 4, 'u1'), bw=(w8.astype('u1'), 4, 'u1'), a=(a.astype('f2'), 4, 'f2'), index=(t.astype('u4').ravel(), 1, 'u4'))
        s.head.update(points=len(v), lo=lo.tolist(), hi=hi.tolist(), data={})
        b = bytearray()
        for k, (x, size, kind) in cols.items():
            while len(b) % 4:
                b.append(0)
            s.head['data'][k] = [len(b), x.size, size, kind]
            b += x.tobytes()
        h = json.dumps(s.head, separators=(',', ':')).encode()
        h += b' ' * (-(len(h) + 4) % 4)
        open(path, 'wb').write(struct.pack('<I', len(h)) + h + b)
        print(path, len(v), 'points', len(t), 'triangles', round((len(b) + len(h)) / 1024), 'KB')
