"""Shared helpers for building the Sticky Fingers models in Blender (bpy).

Run a model script with the Blender Python module, e.g.
    python heist/blender/robber.py            # writes heist/models/robber.glb
    python heist/blender/robber.py --preview out.png

Conventions: metres, Z up, the model faces -Y (Blender "front" view).
The glTF exporter turns that into Y up, facing +Z, which is what the game expects.
"""
import math
import os
import sys

import bpy
import bmesh
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.normpath(os.path.join(HERE, '..', 'models'))


# ---------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.actions, bpy.data.armatures):
        for block in list(coll):
            coll.remove(block)


_mats = {}


def mat(name, color, rough=0.6, metal=0.0, emit=0.0):
    """Flat colour material. color is '#rrggbb'. emit > 0 makes it glow."""
    key = (name, color, rough, metal, emit)
    if key in _mats and _mats[key].name in bpy.data.materials:
        return _mats[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    c = hex_rgb(color)
    bsdf.inputs['Base Color'].default_value = (*c, 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit:
        bsdf.inputs['Emission Color'].default_value = (*c, 1)
        bsdf.inputs['Emission Strength'].default_value = emit
    m.diffuse_color = (*c, 1)
    _mats[key] = m
    return m


def hex_rgb(h):
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    # Blender colours are linear
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in srgb)


# ---------------------------------------------------------------- primitives
def _finish(obj, material, smooth, bevel=0.0, bevel_segments=2):
    if material is not None:
        obj.data.materials.clear()
        obj.data.materials.append(material)
    if bevel:
        mod = obj.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = bevel_segments
        mod.limit_method = 'ANGLE'
        apply_mods(obj)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
        if smooth == 'auto':
            set_auto_smooth(obj)
    return obj


def set_auto_smooth(obj, angle=40):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        pass
    obj.select_set(False)


def apply_mods(obj):
    bpy.context.view_layer.objects.active = obj
    for o in bpy.context.selected_objects:
        o.select_set(False)
    obj.select_set(True)
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    obj.select_set(False)


def _new(op, **kw):
    op(**kw)
    return bpy.context.active_object


def box(name, size, loc=(0, 0, 0), material=None, bevel=0.0, rot=(0, 0, 0), segs=2):
    o = _new(bpy.ops.mesh.primitive_cube_add, size=1, location=loc, rotation=rot)
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True, rotation=False, location=False)
    return _finish(o, material, 'auto' if bevel else False, bevel, segs)


def sphere(name, radius, loc=(0, 0, 0), material=None, scale=(1, 1, 1), segs=16, rings=10, rot=(0, 0, 0)):
    o = _new(bpy.ops.mesh.primitive_uv_sphere_add, radius=radius, location=loc,
             segments=segs, ring_count=rings, rotation=rot)
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True, rotation=False, location=False)
    return _finish(o, material, True)


def cyl(name, radius, depth, loc=(0, 0, 0), material=None, rot=(0, 0, 0), verts=16, bevel=0.0, r2=None):
    if r2 is None:
        o = _new(bpy.ops.mesh.primitive_cylinder_add, radius=radius, depth=depth,
                 location=loc, rotation=rot, vertices=verts)
    else:
        o = _new(bpy.ops.mesh.primitive_cone_add, radius1=radius, radius2=r2, depth=depth,
                 location=loc, rotation=rot, vertices=verts)
    o.name = name
    return _finish(o, material, 'auto', bevel)


def torus(name, major, minor, loc=(0, 0, 0), material=None, rot=(0, 0, 0), seg=24, mseg=8):
    o = _new(bpy.ops.mesh.primitive_torus_add, major_radius=major, minor_radius=minor,
             location=loc, rotation=rot, major_segments=seg, minor_segments=mseg)
    o.name = name
    return _finish(o, material, True)


def capsule(name, radius, length, loc=(0, 0, 0), material=None, scale=(1, 1, 1), segs=14, rings=10):
    """Capsule along Z, total height length + 2*radius, centred on loc."""
    o = sphere(name, radius, (0, 0, 0), material, segs=segs, rings=rings)
    for v in o.data.vertices:
        if v.co.z > 1e-5:
            v.co.z += length / 2
        elif v.co.z < -1e-5:
            v.co.z -= length / 2
    for v in o.data.vertices:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    o.location = loc
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    return o


def limb(name, a, b, r1, r2=None, material=None, segs=12):
    """Rounded tapered tube from point a to point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    L = d.length
    r2 = r1 if r2 is None else r2
    o = capsule(name, 1.0, 0.0, (0, 0, 0), material, segs=segs, rings=10)
    # spheres of radius r1 at bottom, r2 at top, stretched to L
    for v in o.data.vertices:
        top = v.co.z > 0
        r = r2 if top else r1
        v.co = Vector((v.co.x * r, v.co.y * r, v.co.z * r + (L if top else 0)))
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized())
    o.data.transform(rot.to_matrix().to_4x4())
    o.data.transform(Matrix.Translation(a))
    return o


def join(name, objs):
    objs = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    o.data.name = name
    return o


def mirror_x(obj):
    """Duplicate obj mirrored across X (returns the copy)."""
    c = obj.copy()
    c.data = obj.data.copy()
    bpy.context.collection.objects.link(c)
    c.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
    c.data.flip_normals()
    c.name = obj.name.replace('.L', '.R') if '.L' in obj.name else obj.name + '_m'
    return c


def set_origin(obj, point):
    """Move obj's origin to world point without moving the mesh."""
    p = Vector(point) - obj.location
    obj.data.transform(Matrix.Translation(-p))
    obj.location = obj.location + p
    return obj


def profile_extrude(name, pts, width, material=None, bevel=0.0, segs=2, x0=None):
    """Side profile pts [(y, z), ...] (counter-clockwise seen from +X) extruded along X."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    x0 = -width / 2 if x0 is None else x0
    vs = [bm.verts.new((x0, y, z)) for y, z in pts]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in r['geom']:
        if isinstance(v, bmesh.types.BMVert):
            v.co.x += width
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return _finish(o, material, 'auto' if bevel else False, bevel, segs)


def lathe(name, pts, loc=(0, 0, 0), material=None, steps=20, smooth=True):
    """Spin a profile [(radius, z), ...] (bottom to top) around Z."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in pts]
    edges = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + edges, cent=(0, 0, 0), axis=(0, 0, 1),
                   angle=math.radians(360), steps=steps, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return _finish(o, material, 'auto' if smooth else False)


def glass(name, color='#bfe3ff', alpha=0.25):
    m = mat(name, color, rough=0.05)
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = alpha
    try:
        m.surface_render_method = 'BLENDED'
    except Exception:
        m.blend_method = 'BLEND'
    return m


def lineup(objs, gap=0.3):
    """Place objects in a row along X (for previews), keeping each base on the ground."""
    x = 0.0
    for o in objs:
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        w = max(v.x for v in bb) - min(v.x for v in bb)
        o.location.x += x - min(v.x for v in bb)
        x += w + gap


# ---------------------------------------------------------------- rigging
def make_armature(name, bones):
    """bones: list of (name, head, tail, parent or None). Returns armature object."""
    arm = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, arm)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for bn, h, t, parent in bones:
        b = arm.edit_bones.new(bn)
        b.head, b.tail = h, t
        b.roll = 0
        if parent:
            b.parent = eb[parent]
        eb[bn] = b
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def bind_rigid(parts, arm, name):
    """parts: list of (mesh object, bone name). Each part follows one bone 100%.
    Joins everything into one skinned mesh parented to the armature."""
    for obj, bn in parts:
        vg = obj.vertex_groups.new(name=bn)
        vg.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    body = join(name, [p[0] for p in parts])
    body.parent = arm
    mod = body.modifiers.new('Armature', 'ARMATURE')
    mod.object = arm
    return body


def pose_action(arm, name, keys, fps=24, loop=True):
    """keys: list of (frame, {bone: (rx, ry, rz) degrees or dict(rot=..., loc=...)}).
    Creates an action and pushes it to its own NLA track."""
    bpy.context.view_layer.objects.active = arm
    arm.animation_data_create()
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data.action = act
    used = set()
    for _, pose in keys:
        used.update(pose.keys())
    for frame, pose in keys:
        for pb in arm.pose.bones:
            if pb.name not in used:
                continue
            spec = pose.get(pb.name, (0, 0, 0))
            if isinstance(spec, dict):
                rot = spec.get('rot', (0, 0, 0))
                loc = spec.get('loc', None)
            else:
                rot, loc = spec, None
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = [math.radians(a) for a in rot]
            pb.keyframe_insert('rotation_euler', frame=frame)
            if loc is not None or pb.parent is None:
                pb.location = loc or (0, 0, 0)
                pb.keyframe_insert('location', frame=frame)
    # reset pose
    for pb in arm.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
    track = arm.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, int(keys[0][0]), act)
    strip.name = name
    arm.animation_data.action = None
    return act


def walkcycle(n, th, kn, ar, el, lean=0.0, bob=0.02, base_th=0.0, base_kn=0.0, crouch=0.0,
              base_ar=0.0, base_el=-10.0, twist=5.0):
    q = n // 4
    def pose(sideA, sideB, phase):
        # phase 0 = A front contact, 1 = passing (B swings)
        if phase == 0:
            d = {f'thigh.{sideA}': (base_th - th, 0, 0), f'shin.{sideA}': (base_kn + kn * 0.1, 0, 0),
                 f'thigh.{sideB}': (base_th + th * 0.8, 0, 0), f'shin.{sideB}': (base_kn + kn * 0.4, 0, 0),
                 f'upperarm.{sideA}': (base_ar + ar, 0, 0), f'upperarm.{sideB}': (base_ar - ar, 0, 0),
                 f'forearm.{sideA}': (base_el, 0, 0), f'forearm.{sideB}': (base_el + el, 0, 0),
                 'hips': {'rot': (0, twist if sideA == 'L' else -twist, 0), 'loc': (0, -crouch - bob, 0)},
                 'spine': (lean, -twist if sideA == 'L' else twist, 0), 'head': (-lean * 0.6, 0, 0)}
        else:
            d = {f'thigh.{sideA}': (base_th + th * 0.2, 0, 0), f'shin.{sideA}': (base_kn + kn * 0.15, 0, 0),
                 f'thigh.{sideB}': (base_th - th * 0.5, 0, 0), f'shin.{sideB}': (base_kn + kn, 0, 0),
                 f'upperarm.{sideA}': (base_ar, 0, 0), f'upperarm.{sideB}': (base_ar, 0, 0),
                 f'forearm.{sideA}': (base_el + el * 0.5, 0, 0), f'forearm.{sideB}': (base_el + el * 0.5, 0, 0),
                 'hips': {'rot': (0, 0, 0), 'loc': (0, -crouch + bob, 0)},
                 'spine': (lean, 0, 0), 'head': (-lean * 0.6, 0, 0)}
        return d
    k = [(1, pose('L', 'R', 0)), (1 + q, pose('L', 'R', 1)), (1 + 2 * q, pose('R', 'L', 0)),
         (1 + 3 * q, pose('R', 'L', 1)), (1 + n, pose('L', 'R', 0))]
    return k


# ---------------------------------------------------------------- export & preview
def export(name, path=None, animations=False):
    path = path or os.path.join(MODELS, name + '.glb')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    kw = dict(filepath=path, export_format='GLB', export_apply=True, export_yup=True)
    if animations:
        kw.update(export_animations=True, export_animation_mode='NLA_TRACKS',
                  export_force_sampling=True, export_frame_range=False)
    else:
        kw.update(export_animations=False)
    bpy.ops.export_scene.gltf(**kw)
    print('exported', path, os.path.getsize(path), 'bytes')
    return path


def preview(path, views=('front', 'side', 'three_quarter', 'back'), size=420, aspect=1.0,
            action=None, frame=1):
    """Render several views of the scene side by side into one PNG."""
    from PIL import Image
    scn = bpy.context.scene
    if action:
        arm = [o for o in scn.objects if o.type == 'ARMATURE'][0]
        for t in arm.animation_data.nla_tracks:
            t.mute = t.name != action
    scn.frame_set(frame)
    scn.render.engine = 'CYCLES'
    scn.cycles.device = 'CPU'
    scn.cycles.samples = 24
    scn.cycles.use_denoising = False
    scn.render.resolution_x = int(size * aspect)
    scn.render.resolution_y = size
    scn.render.film_transparent = False
    world = bpy.data.worlds.new('w') if not scn.world else scn.world
    scn.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.92, 0.93, 0.95, 1)
    bg.inputs['Strength'].default_value = 0.9
    scn.view_settings.view_transform = 'Standard'

    meshes = [o for o in scn.objects if o.type == 'MESH']
    deps = bpy.context.evaluated_depsgraph_get()
    lo = Vector((1e9,) * 3)
    hi = Vector((-1e9,) * 3)
    for o in meshes:
        ev = o.evaluated_get(deps)
        me = ev.to_mesh()
        for v in me.vertices:
            w = ev.matrix_world @ v.co
            lo = Vector(map(min, lo, w))
            hi = Vector(map(max, hi, w))
        ev.to_mesh_clear()
    centre = (lo + hi) / 2
    radius = max((hi - lo).length / 2, 0.1)

    sun = bpy.data.objects.get('preview_sun')
    if not sun:
        ld = bpy.data.lights.new('preview_sun', 'SUN')
        ld.energy = 3.5
        sun = bpy.data.objects.new('preview_sun', ld)
        scn.collection.objects.link(sun)
    cam = bpy.data.objects.get('preview_cam')
    if not cam:
        cd = bpy.data.cameras.new('preview_cam')
        cam = bpy.data.objects.new('preview_cam', cd)
        scn.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = radius * 2.15 * max(1.0, aspect) ** 0.5
    scn.camera = cam
    dirs = {'front': (0, -1, 0.12), 'side': (1, 0, 0.12), 'back': (0, 1, 0.12),
            'three_quarter': (0.75, -1, 0.45), 'top': (0.3, -0.5, 1.6)}
    tiles = []
    tmp = os.path.splitext(path)[0]
    for i, v in enumerate(views):
        d = Vector(dirs[v]).normalized()
        cam.location = centre + d * radius * 4
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        sd = Vector((d.x + 0.5, d.y - 0.6, 1.3)).normalized()
        sun.rotation_euler = (-sd).to_track_quat('-Z', 'Y').to_euler()
        scn.render.filepath = f'{tmp}_{i}.png'
        bpy.ops.render.render(write_still=True)
        tiles.append(Image.open(scn.render.filepath).convert('RGB'))
    tw = int(size * aspect)
    cols = 1 if aspect > 1.5 else len(tiles)
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new('RGB', (tw * cols, size * rows), 'white')
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % cols) * tw, (i // cols) * size))
        os.remove(f'{tmp}_{i}.png')
    sheet.save(path)
    print('preview', path)


def cli_preview():
    """Returns the --preview path from argv, if any."""
    if '--preview' in sys.argv:
        return sys.argv[sys.argv.index('--preview') + 1]
    return None
