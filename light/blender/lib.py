"""Shared helpers for the Last Light models (Blender Python module, bpy 5.3.1). Copied from deep/blender/lib.py.

Conventions: metres, Z up, models face +Y (the game sees that as -Z, its forward).
The look is stored per vertex: colour RGB = paint colour x baked ambient occlusion, colour A = how far the wind bends it.
The material NAME tells js/fog.js which shader settings to use:
  paint, metal, rock, wood, cloth, skin, plant, glow, glass.
"""
import math
import os
import random
import sys

import bpy          # must come before the other Blender modules
import bmesh
from mathutils import Euler, Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

V = Vector
HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.normpath(os.path.join(HERE, '..', 'models'))
R_Y = Matrix.Rotation(-math.pi / 2, 4, 'X')   # turns a lathe (around Z) to lie along +Y


def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)


def rgb(h, a=0.0):
    """'#rrggbb' to linear RGBA. a is the bend weight."""
    h = h.lstrip('#')
    s = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + .055) / 1.055) ** 2.4 if v > .04045 else v / 12.92 for v in s) + (a,)


def mix(a, b, t):
    t = max(0, min(1, t))
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def material(name):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        n = m.node_tree
        a = n.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Col'
        b = n.nodes['Principled BSDF']
        n.links.new(a.outputs[0], b.inputs['Base Color'])
        if name in ('glow', 'jelly'):
            n.links.new(a.outputs[0], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 1
    return m


class MB:
    """Collects many shapes into one mesh with a colour per face corner."""

    def __init__(s, keep=False, weld=False):
        s.keep, s.weld = keep, weld              # keep: faces already look the right way. weld: join corners first
        s.bm = bmesh.new()
        s.c = s.bm.loops.layers.float_color.new('Col')

    def paint(s, verts, col, smooth=False):
        """col: RGBA tuple or a function (vertex position) -> RGBA"""
        fn = col if callable(col) else None
        for f in {f for v in verts for f in v.link_faces}:
            f.smooth = smooth
            for lp in f.loops:
                lp[s.c] = fn(lp.vert.co) if fn else col

    def _t(s, loc, rot, M, extra=None):
        t = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
        if extra:
            t = t @ extra
        return M @ t if M else t

    def box(s, size, loc=(0, 0, 0), rot=(0, 0, 0), col=(1, 1, 1, 0), M=None):
        vs = bmesh.ops.create_cube(s.bm, size=1, matrix=s._t(loc, rot, M, Matrix.Diagonal((*size, 1))))['verts']
        s.paint(vs, col)
        return vs

    def cone(s, r1, r2, h, loc=(0, 0, 0), rot=(0, 0, 0), col=(1, 1, 1, 0), n=16, M=None, smooth=True):
        vs = bmesh.ops.create_cone(s.bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=h,
                                   matrix=s._t(loc, rot, M))['verts']
        s.paint(vs, col, smooth)
        return vs

    def ball(s, r, loc=(0, 0, 0), scale=(1, 1, 1), col=(1, 1, 1, 0), n=12, M=None, rot=(0, 0, 0)):
        vs = bmesh.ops.create_uvsphere(s.bm, u_segments=n, v_segments=max(3, n // 2 + 1), radius=r,
                                       matrix=s._t(loc, rot, M, Matrix.Diagonal((*scale, 1))))['verts']
        s.paint(vs, col, True)
        return vs

    def ico(s, r, loc=(0, 0, 0), sub=2, col=(1, 1, 1, 0), smooth=True, fn=None):
        vs = bmesh.ops.create_icosphere(s.bm, subdivisions=sub, radius=r)['verts']
        for v in vs:
            if fn:
                v.co = fn(v.co.copy())
            v.co += V(loc)
        s.paint(vs, col, smooth)
        return vs

    def tube(s, a, b, r1, r2=None, col=(1, 1, 1, 0), n=8, cap=True):
        a, b = V(a), V(b)
        d = b - a
        q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        vs = bmesh.ops.create_cone(s.bm, cap_ends=cap, segments=n, radius1=r1, radius2=r1 if r2 is None else r2,
                                   depth=d.length, matrix=Matrix.Translation((a + b) / 2) @ q)['verts']
        s.paint(vs, col, True)
        return vs

    def path(s, pts, radii, col=(1, 1, 1, 0), n=8, flat=1.0, close=True):
        """One smooth tube through many points. col may be a function (t, point) -> RGBA."""
        pts = [V(p) for p in pts]
        N = len(pts)
        rows, t_at = [], {}
        up = V((0, 0, 1))
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, N - 1)] - pts[max(i - 1, 0)]).normalized()
            if abs(d.dot(up)) > .95:
                up = V((0, 1, 0)) if abs(d.y) < .9 else V((1, 0, 0))
            side = d.cross(up).normalized()
            u2 = side.cross(d).normalized()
            r = radii(i / (N - 1)) if callable(radii) else radii
            row = []
            for k in range(n):
                a = 2 * math.pi * k / n
                v = s.bm.verts.new(p + side * math.cos(a) * r + u2 * math.sin(a) * r * flat)
                t_at[v] = i / (N - 1)
                row.append(v)
            rows.append(row)
        faces = []
        for a, b in zip(rows, rows[1:]):
            for k in range(n):
                faces.append(s.bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])))
        if close:
            faces.append(s.bm.faces.new(rows[0][::-1]))
            faces.append(s.bm.faces.new(rows[-1]))
        for f in faces:
            f.smooth = True
            for lp in f.loops:
                lp[s.c] = col(t_at[lp.vert], lp.vert.co) if callable(col) else col

    def lathe(s, pts, M=None, col=(1, 1, 1, 0), n=32, smooth=True):
        """pts: (radius, z) from bottom to top. col may be a function (position) -> RGBA."""
        M = M or Matrix()
        rows = [[s.bm.verts.new(M @ V((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)))
                 for i in range(n)] for r, z in pts]
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                f = s.bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
                f.smooth = smooth
                for lp in f.loops:
                    lp[s.c] = col(lp.vert.co) if callable(col) else col

    def quad(s, pts, col, smooth=True):
        f = s.bm.faces.new([s.bm.verts.new(V(p)) for p in pts])
        f.smooth = smooth
        for i, lp in enumerate(f.loops):
            lp[s.c] = col[i] if isinstance(col, list) else col(lp.vert.co) if callable(col) else col

    def sheet(s, fn, nu, nv, col):
        """Surface fn(u, v) -> point, u and v in 0..1. col: function (u, v, point) -> RGBA or a tuple."""
        g = [[s.bm.verts.new(V(fn(i / nu, j / nv))) for j in range(nv + 1)] for i in range(nu + 1)]
        uv = {g[i][j]: (i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)}
        for i in range(nu):
            for j in range(nv):
                f = s.bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
                f.smooth = True
                for lp in f.loops:
                    lp[s.c] = col(*uv[lp.vert], lp.vert.co) if callable(col) else col

    def obj(s, name, mat, bevel=0.0, solid=0.0):
        me = bpy.data.meshes.new(name)
        if s.weld:
            bmesh.ops.remove_doubles(s.bm, verts=s.bm.verts, dist=.001)
        if not solid and not s.keep:
            bmesh.ops.recalc_face_normals(s.bm, faces=s.bm.faces)
        s.bm.to_mesh(me)
        s.bm.free()
        me.materials.append(material(mat))
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        if solid:
            m = o.modifiers.new('s', 'SOLIDIFY')
            m.thickness = solid
        if bevel:
            m = o.modifiers.new('b', 'BEVEL')
            m.width = bevel
            m.segments = 1
            m.limit_method = 'ANGLE'
            m.angle_limit = .7
            m.harden_normals = True
        return o


def rock_fn(seed, rough=1.0):
    o = V((seed * 7.3, seed * 1.7, seed * 3.1))
    return lambda p: p * (1 + .42 * noise.noise(p * 1.1 + o) + .2 * rough * noise.noise(p * 2.7 + o)
                          + .07 * rough * noise.noise(p * 7 + o))


def apply_mods(o):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me


def bake_ao(objs, dist=1.5, strength=.8, rays=28, ground=None, skip=('glow', 'glass', 'jelly')):
    """Darkens the vertex colours where surfaces are close together (creases, under parts)."""
    verts, polys, base = [], [], 0
    solid = [o for o in objs if o.data.materials[0].name not in ('glass', 'jelly')]
    for o in solid:
        verts += [o.matrix_world @ v.co for v in o.data.vertices]
        polys += [[base + i for i in p.vertices] for p in o.data.polygons]
        base = len(verts)
    if ground is not None:
        polys.append([base, base + 1, base + 2, base + 3])
        verts += [V((-99, -99, ground)), V((99, -99, ground)), V((99, 99, ground)), V((-99, 99, ground))]
    tree = BVHTree.FromPolygons(verts, polys)
    dirs = []
    for i in range(rays):                       # cosine-weighted hemisphere
        r, a = math.sqrt((i + .5) / rays), i * 2.39996
        dirs.append(V((r * math.cos(a), r * math.sin(a), math.sqrt(1 - r * r))))
    for o in solid:
        if o.data.materials[0].name in skip:
            continue
        me = o.data
        rot = o.matrix_world.to_3x3()
        cache = {}
        col = me.color_attributes['Col'].data
        cn = me.corner_normals
        for lp in me.loops:
            n = (rot @ cn[lp.index].vector).normalized()
            key = (lp.vertex_index, round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key not in cache:
                q = n.to_track_quat('Z', 'Y')
                p = o.matrix_world @ me.vertices[lp.vertex_index].co + n * .012
                occ = 0
                for d in dirs:
                    h = tree.ray_cast(p, q @ d, dist)
                    if h[0] is not None:
                        occ += 1 - (h[3] / dist) ** .7
                cache[key] = 1 - strength * occ / rays
            k = cache[key]
            c = col[lp.index].color
            col[lp.index].color = (c[0] * k, c[1] * k, c[2] * k, c[3])


def finish(objs=None, ao=1.5, strength=.8, ground=None, rays=28):
    objs = objs or [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in objs:
        apply_mods(o)
    bpy.context.view_layer.update()
    if ao:
        bake_ao(objs, ao, strength, rays, ground)
    for o in objs:
        o.data.color_attributes.active_color = o.data.color_attributes['Col']
        o.data.color_attributes.render_color_index = 0
    return objs


def group(name, objs, loc=(0, 0, 0), parent=None):
    """Puts objects under one named empty: the game finds models and moving parts by these names."""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.parent = parent
    e.location = loc
    bpy.context.view_layer.update()
    for o in objs:
        mw = o.matrix_world.copy()
        o.parent = e
        o.matrix_world = mw
    return e


def pivot(o, p):
    """Moves the object's origin to p (world) without moving the mesh."""
    p = V(p)
    o.data.transform(Matrix.Translation(-p))
    o.location = p


def tris(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs if o.type == 'MESH')


def export(name):
    os.makedirs(MODELS, exist_ok=True)
    path = os.path.join(MODELS, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=False,
                              export_vertex_color='ACTIVE', export_texcoords=False, export_animations=False,
                              export_materials='EXPORT', export_lights=False, export_cameras=False)
    objs = list(bpy.context.scene.objects)
    print(f'{name}.glb  {os.path.getsize(path) / 1024:.0f} KB  {tris(objs)} triangles')


def preview(path, view=(.8, 1, .45), size=(900, 600), world='#30505c', objs=None):
    """Quick picture of the scene as it is, to check a model by eye."""
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 16
    s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = size
    s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = rgb(world, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 1.2
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ v.co for o in s.objects if o.type == 'MESH' for v in o.data.vertices]
    lo = V([min(p[i] for p in pts) for i in range(3)])
    hi = V([max(p[i] for p in pts) for i in range(3)])
    c, r = (lo + hi) / 2, (hi - lo).length / 2
    d = V(view).normalized()
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    s.collection.objects.link(cam)
    cam.location = c + d * r * 3
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 50
    cam.data.clip_end = 1000
    s.camera = cam
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    s.collection.objects.link(sun)
    sun.data.energy = 3
    sun.rotation_euler = (.6, .5, .3)
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)


def done(name):
    """Export, and draw a preview when asked: python sub.py --preview out.png [x,y,z view direction]"""
    export(name)
    if '--preview' in sys.argv:
        i = sys.argv.index('--preview')
        view = tuple(float(x) for x in sys.argv[i + 2].split(',')) if len(sys.argv) > i + 2 else (.8, 1, .45)
        preview(sys.argv[i + 1], view)


def spline(pts, t):
    """Smooth curve through a list of number tuples, t in 0..1."""
    n = len(pts) - 1
    f = max(0, min(n - 1e-6, t * n))
    i = int(f)
    f -= i
    a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(n, i + 2)]
    return tuple(.5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f ** 3)
                 for p, q, r, s in zip(a, b, c, d))


def body(b, secs, col, nu=36, nv=20, sharp=1.0):
    """Animal body along Y. secs: (y, centre z, half height, half width) from tail to nose.
    col: function (t, up, point) -> RGBA with up = -1 belly .. 1 back."""
    def fn(u, v):
        y, z, h, w = spline(secs, u)
        a = v * 2 * math.pi
        c, s = math.cos(a), math.sin(a)
        return V((max(w, .002) * abs(s) ** sharp * (1 if s > 0 else -1), y, z - max(h, .002) * c))
    b.sheet(fn, nu, nv, lambda u, v, p: col(u, -math.cos(v * 2 * math.pi), p))


def fin(b, root, tip, col, nu=5, nv=6, bow=0.0, edge=.5):
    """Thin fin between two curves of points: root line and tip line."""
    def fn(u, v):
        p, q = V(spline(root, v)), V(spline(tip, v))
        return p.lerp(q, u) + V((bow * math.sin(u * math.pi), 0, 0))
    b.sheet(fn, nu, nv, col if callable(col) else (lambda u, v, p: col))


_out = [0]


def add(name, ao=1.0, strength=.75, ground=-.05, bevel=0.0, rays=18, **parts):
    """Finishes one model (material name -> MB) and puts it beside the others in the file."""
    objs = [b.obj(f'{name}_{m}', m.rstrip('0123456789'), bevel if m in ('wood', 'paint', 'metal') else 0) for m, b in parts.items()]
    finish(objs, ao=ao, strength=strength, ground=ground, rays=rays)
    e = group(name, objs)
    e.location = (_out[0] * 7, 0, 0)
    _out[0] += 1
    return e


def limbs(name, parts, parents, at, ao=.4):
    """A creature made of parts that the game moves. parts: name -> {material: MB}, at: name -> joint position."""
    objs = {k: [b.obj(f'{k}_{m}', m) for m, b in v.items()] for k, v in parts.items()}
    finish([o for v in objs.values() for o in v], ao=ao, strength=.6)
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    E = {}
    for k in parts:
        p = parents.get(k)
        E[k] = group(k, objs[k], V(at[k]) - (V(at[p]) if p else V((0, 0, 0))), E[p] if p else root)
    root.location = (_out[0] * 7, 0, 0)
    _out[0] += 1


def grain(a, b, s=3.0, stretch=(1, 1, 1), seed=0):
    """Colour function: two colours mixed by noise."""
    a, b, k, o = rgb(a), rgb(b), V(stretch), V((seed * 3.7, seed, seed * 1.3))

    def fn(*q):                                  # the point is always the last argument (path and sheet send more)
        p = q[-1]
        return mix(a, b, .5 + 1.1 * noise.noise(V((p.x * k.x, p.y * k.y, p.z * k.z)) * s + o))
    return fn
