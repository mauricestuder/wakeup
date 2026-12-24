"""Packs the numbers in finished GLB files tighter, without a visible change:  python3 slim.py a.glb b.glb ...
Normals: 8 bits, vertex colours: 8 bits, texture positions between 0 and 1: 16 bits. Doing it twice changes nothing."""
import sys, json, struct
import numpy as np
SIZE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
KIND = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}


def slim(path):
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]
    j = json.loads(raw[20:20 + n]); body = raw[28 + n:]; views, acc = j['bufferViews'], j['accessors']
    def read(a):
        v, k, t = views[a['bufferView']], SIZE[a['type']], np.dtype(KIND[a['componentType']]); at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.lib.stride_tricks.as_strided(np.frombuffer(body, t, 1, at), (a['count'], k), (v.get('byteStride', k * t.itemsize), t.itemsize)).astype('f8')
    new, small = {}, False
    for m in j['meshes']:
        for p in m['primitives']:
            for name, i in p['attributes'].items():
                a = acc[i]; c = a['componentType']
                if i in new or 'sparse' in a: continue
                if name == 'NORMAL' and c == 5126:
                    d = np.round(read(a) * 127).astype('i1'); new[i] = np.pad(d, ((0, 0), (0, 1))), 5120
                elif name.startswith('COLOR') and c in (5123, 5126):
                    d = read(a) / (65535 if c == 5123 else 1); d = np.round(d.clip(0, 1) * 255).astype('u1'); new[i] = (np.pad(d, ((0, 0), (0, 4 - d.shape[1])), constant_values=255), 5121); a['type'] = 'VEC4'
                elif name.startswith('TEXCOORD') and c == 5126:
                    d = read(a)
                    if d.min() < 0 or d.max() > 1: continue
                    new[i] = np.round(d * 65535).astype('<u2'), 5123
    if not new: return
    # every view that somebody still needs is copied, each new list gets a view of its own
    out, nv, where = bytearray(), [], {}
    def put(b, v):
        out.extend(b'\0' * (-len(out) % 4)); nv.append({**v, 'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b)}); out.extend(b); return len(nv) - 1
    def keep(i):
        if i not in where: v = views[i]; o = v.get('byteOffset', 0); where[i] = put(body[o:o + v['byteLength']], v)
        return where[i]
    for i, a in enumerate(acc):
        if i in new:
            d, c = new[i]; a.pop('byteOffset', None); a.pop('min', None); a.pop('max', None); a.update(componentType=c, normalized=True, bufferView=put(d.tobytes(), {'byteStride': d.shape[1] * d.itemsize, 'target': 34962}))
        elif 'bufferView' in a: a['bufferView'] = keep(a['bufferView'])
        for k in ('indices', 'values') if 'sparse' in a else (): a['sparse'][k]['bufferView'] = keep(a['sparse'][k]['bufferView'])
    for im in j.get('images', []):
        if 'bufferView' in im: im['bufferView'] = keep(im['bufferView'])
    j['bufferViews'] = nv; out.extend(b'\0' * (-len(out) % 4)); j['buffers'] = [{'byteLength': len(out)}]
    for k in ('extensionsUsed', 'extensionsRequired'): j[k] = sorted({*j.get(k, []), 'KHR_mesh_quantization'})
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(out)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + out)
    print(path.split('/')[-1], len(raw) // 1024, '->', (28 + len(t) + len(out)) // 1024, 'KB')


if __name__ == '__main__':
    for f in sys.argv[1:]: slim(f)
