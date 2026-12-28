"""Small modelling kit: every function adds one solid piece to MESH and ties it to a bone (rigid) and a material."""
import bpy, bmesh, math
from mathutils import Matrix, Vector
V = Vector
T = lambda x=0, y=0, z=0: Matrix.Translation((x, y, z))
R = lambda deg, axis: Matrix.Rotation(math.radians(deg), 4, axis)
class Level:
    """how fine the model is built. small: parts under this size are left out; round: share of the sides of round parts, least: at least so many; wire: length of one piece of hose; moss: lumps in a clump"""
    close  = dict(small=0,    round=.46, least=6, bevel=.0021, corner=2, wire=.026, wire_sides=4, moss=3, rim=40, smooth_rim=True)
    medium = dict(small=.034, round=.30, least=5, bevel=9,     corner=0, wire=.070, wire_sides=3, moss=1, rim=22, smooth_rim=False)
L = dict(Level.close)
sides = lambda n: n if n <= L['least'] else max(L['least'], round(n * L['round']))
ALONG_X, ALONG_Y = R(90, 'Y'), R(-90, 'X')      # turn something that stands along Z


class Mesh:
    def __init__(s): s.v, s.w, s.f, s.m, s.own, s.parts = [], [], [], [], [], 0

    def add(s, bm, M, bone, mat):
        """bone: a name, or a list with one {bone: weight} per vertex"""
        xs = [v.co for v in bm.verts]; s.parts += 1
        if not xs or V([max(c[i] for c in xs) - min(c[i] for c in xs) for i in range(3)]).length < L['small']: bm.free(); return
        bm.verts.index_update(); at = len(s.v); flip = M.determinant() < 0
        k = s.parts; move = V((k * .618 % 1, k * .414 % 1, k * .732 % 1)) * 7       # every part has its own brush strokes
        for i, v in enumerate(bm.verts):
            s.own.append(v.co + move)
            s.v.append(M @ v.co); s.w.append({bone: 1.0} if isinstance(bone, str) else bone[i])
        for f in bm.faces:
            ids = [at + v.index for v in f.verts]
            s.f.append(ids[::-1] if flip else ids); s.m.append(mat)
        bm.free()


MESH = Mesh()


def finish(bm, bevel, seg=1, angle=28):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel and bevel >= L['bevel']:
        bm.normal_update()
        e = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angle)]
        bmesh.ops.bevel(bm, geom=e, offset=bevel, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def skin_rings(rings, closed_ring=True, cap=True, loop=False):
    """joins rows of points to a surface"""
    bm = bmesh.new(); rows = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rows[0])
    for i in range(len(rows) if loop else len(rows) - 1):
        a, b = rows[i], rows[(i + 1) % len(rows)]
        for k in range(n if closed_ring else n - 1):
            q = [a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]]
            bm.faces.new(q)
    if cap and not loop: bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    return bm


def box(bone, mat, M, size, bevel=.002):
    x, y, z = (a / 2 for a in size)
    MESH.add(finish(skin_rings([[(-x, -y, h), (x, -y, h), (x, y, h), (-x, y, h)] for h in (-z, z)]), bevel), M, bone, mat)


def cyl(bone, mat, M, r, h, seg=20, bevel=.0015, r2=None, turn=0):
    """stands on the origin along +Z"""
    seg = sides(seg)
    c = [(math.cos(2 * math.pi * k / seg + turn), math.sin(2 * math.pi * k / seg + turn)) for k in range(seg)]
    MESH.add(finish(skin_rings([[(a * q, b * q, z) for a, b in c] for q, z in ((r, 0), (r if r2 is None else r2, h))]), bevel, 1, 40), M, bone, mat)


def lathe_bm(profile, seg, loop=False):
    rings = [[(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z) for k in range(seg)] for r, z in profile]
    bm = skin_rings(rings, cap=not loop, loop=loop)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return finish(bm, 0)


def lathe(bone, mat, M, profile, seg=24, loop=False): MESH.add(lathe_bm(profile, sides(seg) if seg < 60 else L['rim'], loop), M, bone, mat)


def loft(bone, mat, M, sections, bevel=.0018):
    """faceted beam along X: sections (x, width y, height z, shift z, chamfer)"""
    rings = []; plain = not L['smooth_rim']
    if plain and len(sections) > 3: sections = [sections[0], max(sections[1:-1], key=lambda q: q[1]), sections[-1]]
    for x, w, h, dz, c in sections:
        a, b = w / 2, h / 2
        if plain: rings.append([(x, y, z + dz) for y, z in ((-a, -b), (a, -b), (a, b), (-a, b))]); continue
        rings.append([(x, y, z + dz) for y, z in ((-a + c, -b), (a - c, -b), (a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c))])
    MESH.add(finish(skin_rings(rings), bevel, 1, 16), M, bone, mat)


def rounded(pts, n=4):
    """pts: (x, y, corner radius) -> list of points"""
    out = []; N = len(pts)
    for i, (x, y, r) in enumerate(pts):
        p = V((x, y))
        if not r: out.append(p); continue
        a, b = V(pts[i - 1][:2]) - p, V(pts[(i + 1) % N][:2]) - p
        d = min(r / math.tan(a.angle(b) / 2), a.length * .49, b.length * .49)
        s, e = p + a.normalized() * d, p + b.normalized() * d
        m = min(n, L['corner'])
        if not m: out.append(p); continue
        for k in range(m + 1):
            t = k / m; out.append(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t)
    return out


def prism_bm(poly, h, bevel=0): return finish(skin_rings([[(p[0], p[1], z) for p in poly] for z in (-h / 2, h / 2)]), bevel, 1, 40)
def prism(bone, mat, M, poly, h, bevel=.001): MESH.add(prism_bm(poly, h, bevel), M, bone, mat)


def bolt(bone, mat, M, r=.005, h=.004):
    c = [(r * math.cos(math.pi * k / 3), r * math.sin(math.pi * k / 3)) for k in range(6)]; bm = skin_rings([[(x, y, -.001) for x, y in c], [(x, y, h) for x, y in c]])
    bm.normal_update(); bmesh.ops.delete(bm, geom=[min(bm.faces, key=lambda f: f.calc_center_median().z)], context='FACES'); MESH.add(bm, M, bone, mat)         # its hidden side is open


def tube(mat, ctrl, r=.003, seg=6, step=.012, stiff=False):
    """a wire or hose through ctrl = [(point, bone)]; between two points it follows both bones"""
    P = [V(p) for p, _ in ctrl]; B = [b for _, b in ctrl]; pts, ws = [], []
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; p0 = P[i - 1] if i else a * 2 - b; p3 = P[i + 2] if i + 2 < len(P) else b * 2 - a
        n = max(1 if L['wire'] > .05 else 2, round((b - a).length / max(step, L['wire'])))
        for k in range(n + (i == len(P) - 2)):
            t = k / n
            pts.append(a.lerp(b, t) if stiff else .5 * (2 * a + (b - p0) * t + (2 * p0 - 5 * a + 4 * b - p3) * t * t + (3 * a - p0 - 3 * b + p3) * t ** 3))
            s = t * t * (3 - 2 * t)
            ws.append({B[i]: 1.0} if B[i] == B[i + 1] else {B[i]: 1 - s, B[i + 1]: s})
    seg = min(seg, L['wire_sides']); r *= 1.1; rings, w, up = [], [], None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if up is None: up = d.orthogonal().normalized()
        up = (up - d * up.dot(d)).normalized(); side = d.cross(up)
        rings.append([p + (up * math.cos(2 * math.pi * k / seg) + side * math.sin(2 * math.pi * k / seg)) * r for k in range(seg)])
        w += [{b: q for b, q in ws[i].items() if q > .001}] * seg
    MESH.add(finish(skin_rings(rings), 0), Matrix(), w, mat)


def armour(bone, mat, M, sections, bevel=.0014, tip=0):
    """plate shell along X like on the big walkers: flat back, two sides, two slanted planes and a narrow front. sections: (x, width, back z, side z, front z, front width)"""
    MESH.add(finish(skin_rings([[(x + (tip if abs(y) < w * .4 and z == f else 0), y, z) for y, z in ((-w / 2, b), (w / 2, b), (w / 2, s), (n / 2, f), (-n / 2, f), (-w / 2, s))] for x, w, b, s, f, n in sections]), bevel, 1, 16), M, bone, mat)


def moss(bone, spots, seed=1):
    """soft clumps with leafy edges. spots: (point, size, up direction)"""
    import random; r = random.Random(seed)
    for p, size, up in spots:
        up = V(up).normalized(); q = up.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for k in range(L['moss']):
            a = r.uniform(0, 6.28); d = size * r.uniform(0, .8) * (k > 0); s = size * r.uniform(.42, .68) * (1.25 if L['moss'] < 3 else 1)
            bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
            for v in bm.verts: v.co = v.co * (1 + .30 * math.sin(v.co.x * 5 + k) * math.sin(v.co.y * 6 + a) + r.uniform(-.13, .13)); v.co.x *= s; v.co.y *= s * r.uniform(.8, .95); v.co.z *= s * .48
            MESH.add(bm, T(*V(p)) @ q @ T(math.cos(a) * d, math.sin(a) * d, s * .12) @ R(math.degrees(a), 'Z'), bone, 'moss')


def vine(bone, pts, leaf=.010, seed=1):
    if L['moss'] < 3: leaf *= 1.9
    """a hanging strand with pointed leaves"""
    import random; r = random.Random(seed); tube('moss', [(p, bone) for p in pts], .0013, 4, .02); P = [V(p) for p in pts]
    for i in range(len(P) - 1):
        n = max(1, round((P[i + 1] - P[i]).length / (leaf * .62)))
        for k in range(n):
            s = leaf * r.uniform(.7, 1.15) * (1 - .45 * (i + k / n) / (len(P) - 1)); M = T(*P[i].lerp(P[i + 1], k / n)) @ R(r.uniform(0, 360), 'Z') @ R(r.uniform(35, 75), 'Y')
            bm = bmesh.new()
            for h, turn in ((0, 1), (-.0008, -1)): bm.faces.new([bm.verts.new((x * s, y * s, z * s + h)) for x, y, z in ((0, 0, 0), (.45, -.36, .1), (1.1, 0, -.1), (.45, .36, .1))][::turn])
            MESH.add(bm, M, bone, 'moss')


def boolean(base, cutters, bevel):
    """base minus all cutters, then a small bevel on what is sharp"""
    def ob(bm, name):
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
    o = ob(base, 'base'); cs = [ob(c, 'cut') for c in cutters]
    for c in cs:
        m = o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
    bpy.context.view_layer.update()
    bm = bmesh.new(); bm.from_mesh(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh())
    for x in [o, *cs]: bpy.data.objects.remove(x)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts, edges=bm.edges)
    return finish(bm, bevel, 1, 32)
