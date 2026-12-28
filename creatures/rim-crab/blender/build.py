"""python3 build.py [close|medium|far] [folder for the pictures] [fast]   builds, bakes and exports ../rim-crab.glb, ../rim-crab-medium.glb or ../rim-crab-far.glb   (pip install bpy numpy pillow)"""
import sys, os, math, time
import bpy, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kit, rig, crab
from mathutils import Matrix


def make(level):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    crab.build(level); M = kit.MESH
    me = bpy.data.meshes.new('RimCrab'); me.from_pydata(M.v, [], M.f); names = list(dict.fromkeys(M.m))
    for n in names: me.materials.append(bpy.data.materials.new(n))
    me.polygons.foreach_set('material_index', [names.index(m) for m in M.m]); me.validate(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(30))
    me.attributes.new('own', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', [c for p in M.own for c in p])
    ob = bpy.data.objects.new('RimCrab', me); bpy.context.collection.objects.link(ob)
    for b in rig.PARENT: ob.vertex_groups.new(name=b)
    groups = {}
    for i, w in enumerate(M.w):
        for b, q in w.items(): groups.setdefault((b, round(q, 4)), []).append(i)
    for (b, q), ids in groups.items(): ob.vertex_groups[b].add(ids, q, 'REPLACE')
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    m = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60; bpy.ops.object.modifier_apply(modifier='wn')
    me.calc_loop_triangles(); print('triangles', len(me.loop_triangles), 'vertices', len(me.vertices))
    return ob


def clearance():
    """no moving leg part may touch the wheel, in any picture of any clip"""
    M = kit.MESH; pts = {}
    for v, w in zip(M.v, M.w):
        for b in w:
            if b[:-2] in ('femur', 'tibia', 'pushA', 'pushB') and w[b] == 1: pts.setdefault(b, []).append((*(rig.REST[b].inverted() @ v), 1))
    worst = 9
    for name, (fn, n) in rig.CLIPS.items():
        low = 9
        for i in range(0, n, 3 if n > 60 else 1):
            F = rig.frames(**fn(i / n)); inv = (F['body'] @ rig.RIM).inverted()
            for b, p in pts.items():
                q = np.array(p) @ np.array(inv @ F[b]).T; r = np.hypot(q[:, 0], q[:, 1]); near = r < .224
                if near.any():
                    g = float((-.0905 - q[near, 2]).min())
                    if g < low: low, who = g, (b, i)
        print(f'{name}: smallest gap leg to rim {low * 1000:.1f} mm', who); worst = min(worst, low)
    return worst


def cam(loc, at, lens=60):
    from mathutils import Vector as V
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); c.data.lens = lens; c.data.clip_start = .01
    c.location = loc; c.rotation_euler = (V(at) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); return c


def look(path, views, size=900, spp=24):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.render.resolution_x = s.render.resolution_y = size
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .7, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
    l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); l.data.energy = 3.5; l.data.angle = .05; l.rotation_euler = (.7, .15, -.6); bpy.context.collection.objects.link(l)
    bpy.ops.mesh.primitive_plane_add(size=200); s.view_settings.view_transform = 'AgX'
    for name, loc, at, lens in views:
        s.camera = cam(loc, at, lens); s.render.filepath = f'{path}/{name}.png'; bpy.ops.render.render(write_still=True)


VIEWS = [('front', (.75, -1.45, .75), (0, -.03, .22), 60), ('top', (.35, -.75, 1.35), (0, -.02, .25), 60), ('side', (1.6, .1, .32), (0, 0, .22), 60), ('low', (-.5, -1.0, .12), (-.02, -.1, .22), 60)]
if __name__ == '__main__':
    args = sys.argv[1:]; level = args.pop(0) if args and args[0] in ('close', 'medium', 'far') else 'close'; ob = make(level); gap = clearance()
    if 'look' in sys.argv:
        C = dict(red=(.42, .07, .04), cream=(.7, .6, .42), ochre=(.7, .38, .06), steel=(.12, .13, .14), iron=(.2, .09, .05), alloy=(.5, .5, .48), chrome=(.6, .6, .6), rubber=(.03, .03, .03), brass=(.6, .4, .12), wood=(.3, .13, .05), wire_red=(.5, .03, .02), wire_ochre=(.7, .4, .03), wire_black=(.02, .02, .02), wire_teal=(.03, .25, .25), moss=(.2, .3, .05), lens=(1, .4, .02), darkglass=(.02, .02, .03))
        for m in ob.data.materials: m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*C[m.name], 1); b.inputs['Roughness'].default_value = .5
        look(sys.argv[-1], VIEWS)
    else:
        import paint, export
        small = 'fast' in args; tex = args[0] if args and args[0] != 'fast' else os.path.join(HERE, 'out', level); size = {'close': 2048, 'medium': 1024, 'far': 512}[level]
        paint.bake(ob, tex, size // 2 if small else size, spp=4 if small else 8); export.save(ob, os.path.abspath(os.path.join(HERE, '..', {'close': 'rim-crab.glb'}.get(level, f'rim-crab-{level}.glb'))), tex)
