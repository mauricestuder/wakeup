"""Reads the CC0 MakeHuman data of the npm package ara3d-data 1.4.0 (only while building). Set BODY_DATA to its assets folder."""
import gzip
import json
import os
import struct

import numpy as np

DATA = os.environ.get('BODY_DATA', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'node_modules/ara3d-data/assets'))
T = {'Float32Array': 'f4', 'Uint32Array': 'u4', 'Uint16Array': 'u2', 'Int16Array': 'i2', 'Uint8Array': 'u1'}


def pack(file):
    b = open(os.path.join(DATA, file), 'rb').read()
    if b[:2] == b'\x1f\x8b':
        b = gzip.decompress(b)
    n = struct.unpack('<I', b[4:8])[0]
    head = json.loads(b[8:8 + n])
    return head['meta'], {a['name']: np.frombuffer(b, '<' + T[a['type']], a['length'], 8 + n + a['offset']) for a in head['arrays']}


def catalog():
    return json.load(open(os.path.join(DATA, 'catalog.json')))
