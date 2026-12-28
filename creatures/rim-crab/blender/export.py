"""Puts the baked pictures, the skeleton and the clips on the model and writes the GLB."""
import bpy, math, os
from mathutils import Matrix, Vector
import rig
FPS = 30


def materials(ob, folder):
    lens = [m.name for m in ob.data.materials].index('lens'); old = [p.material_index == lens for p in ob.data.polygons]; ob.data.materials.clear()
    m = bpy.data.materials.new('RimCrab'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    def tex(k):
        n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f'{folder}/{k}.png'); n.image.name = 'rimcrab_' + k; n.image.colorspace_settings.name = 'sRGB' if k == 'color' else 'Non-Color'; return n.outputs[0]
    t.links.new(tex('color'), b.inputs['Base Color']); sep = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(tex('orm'), sep.inputs[0])
    t.links.new(sep.outputs[1], b.inputs['Roughness']); t.links.new(sep.outputs[2], b.inputs['Metallic'])
    nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(tex('normal'), nm.inputs['Color']); t.links.new(nm.outputs[0], b.inputs['Normal'])
    g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); gn = t.nodes.new('ShaderNodeGroup'); gn.node_tree = g; t.links.new(sep.outputs[0], gn.inputs[0])
    l = bpy.data.materials.new('AmberLens'); l.use_nodes = True; b = l.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (.62, .17, .008, 1); b.inputs['Roughness'].default_value = .12; b.inputs['Emission Color'].default_value = (1, .27, .012, 1); b.inputs['Emission Strength'].default_value = .45
    ob.data.materials.append(m); ob.data.materials.append(l); ob.data.polygons.foreach_set('material_index', [int(x) for x in old])


def skeleton(ob):
    arm = bpy.data.objects.new('RimCrabRig', bpy.data.armatures.new('RimCrabRig')); bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for name, parent in rig.PARENT.items():
        b = arm.data.edit_bones.new(name); M = rig.REST[name]; b.head = (0, 0, 0); b.tail = (0, .04, 0); b.matrix = M
        if parent: b.parent = arm.data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.parent = arm; m = ob.modifiers.new('rig', 'ARMATURE'); m.object = arm; return arm


def clips(arm):
    rest = {b.name: b.matrix_local.copy() for b in arm.data.bones}; arm.animation_data_create()
    for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
    for name, (fn, n) in rig.CLIPS.items():
        act = bpy.data.actions.new(name); arm.animation_data.action = act; last = {}
        for i in range(n + 1):
            F = rig.frames(**fn(i / n if i < n else 0)); P = {b: F[b] @ rig.REST[b].inverted() @ rest[b] for b in F}
            if name == 'Idle' and i % 2 and i != n: continue
            for b, par in rig.PARENT.items():
                L = rest[b] if not par else rest[par].inverted() @ rest[b]; W = P[b] if not par else P[par].inverted() @ P[b]
                loc, q, _ = (L.inverted() @ W).decompose(); pb = arm.pose.bones[b]
                if b in last and last[b].dot(q) < 0: q.negate()
                last[b] = q; pb.location = loc; pb.rotation_quaternion = q
                pb.keyframe_insert('location', frame=i); pb.keyframe_insert('rotation_quaternion', frame=i)
        slot = arm.animation_data.action_slot; tr = arm.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act); st.action_slot = slot; arm.animation_data.action = None
    for pb in arm.pose.bones: pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0)


def save(ob, path, folder):
    materials(ob, folder); arm = skeleton(ob); bpy.context.scene.render.fps = FPS; clips(arm)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='JPEG', export_image_quality=90, export_jpeg_quality=90, export_tangents=False, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_influence_nb=4)
    print('GLB', os.path.getsize(path) // 1024, 'KB'); return arm
