"""Painted metal: node materials (dabs of colour, worn edges, rust, grime) and their baking into three pictures."""
import bpy, os, time
import numpy as np
from PIL import Image
#        colour a, colour b, metal, rough, rust, chips (bare metal at edges), grime
LOOK = {
    'red':    ((.330, .062, .034), (.500, .130, .070), 0, .66, .36, 1.0, .65),
    'cream':  ((.520, .430, .285), (.700, .610, .430), 0, .60, .34, 1.0, .8),
    'ochre':  ((.480, .215, .026), (.680, .350, .055), 0, .60, .36, 1.0, .8),
    'steel':  ((.135, .142, .145), (.245, .250, .242), .30, .56, .24, .7, .55),
    'iron':   ((.200, .080, .040), (.370, .160, .075), .10, .80, .50, .3, .55),
    'alloy':  ((.440, .440, .420), (.570, .568, .540), .50, .44, .12, .6, .85),
    'chrome': ((.420, .430, .440), (.620, .620, .610), .85, .28, .12, .3, .6),
    'rubber': ((.018, .018, .020), (.040, .039, .038), 0, .85, 0, .15, .5),
    'brass':  ((.380, .190, .050), (.600, .350, .110), .75, .40, .10, .4, .7),
    'wood':   ((.170, .058, .022), (.300, .120, .045), 0, .75, 0, .5, .6),
    'wire_red':   ((.330, .022, .016), (.460, .045, .028), 0, .55, 0, .1, .5),
    'wire_ochre': ((.480, .230, .020), (.620, .330, .040), 0, .55, 0, .1, .5),
    'wire_black': ((.016, .017, .020), (.034, .034, .036), 0, .55, 0, .1, .5),
    'wire_teal':  ((.020, .130, .130), (.035, .200, .190), 0, .55, 0, .1, .5),
    'darkglass':  ((.006, .008, .012), (.016, .022, .034), 0, .12, 0, 0, .1),
}


class Nodes:
    """short names for shader nodes"""
    def __init__(s, tree): s.t = tree; tree.nodes.clear()
    def new(s, kind, inputs=(), **props):
        n = s.t.nodes.new('ShaderNode' + kind)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in dict(inputs).items(): s.put(n.inputs[k], v)
        return n
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        else: sock.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and sock.type == 'RGBA' else v
    def m(s, op, a, b=0., clamp=False): return s.new('Math', {0: a, 1: b}, operation=op, use_clamp=clamp).outputs[0]
    def step(s, x, a, b): return s.new('MapRange', {'Value': x, 'From Min': a, 'From Max': b}, interpolation_type='SMOOTHSTEP').outputs[0]
    def mix(s, f, a, b):
        n = s.new('Mix', data_type='RGBA'); s.put(n.inputs[0], f); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def noise(s, v, scale, detail=3., rough=.55): return s.new('TexNoise', {'Vector': v, 'Scale': scale, 'Detail': detail, 'Roughness': rough}).outputs[0]


def paint(mat):
    a, b, metal, rough, rust, chips, grime = LOOK.get(mat.name, LOOK['darkglass'])
    mat.use_nodes = True; n = Nodes(mat.node_tree); geo = n.new('NewGeometry'); pos = geo.outputs['Position']
    # brush dabs: cells with a wobbly edge, each with its own value
    wob = n.new('TexNoise', {'Vector': pos, 'Scale': 26., 'Detail': 2.}).outputs[1]
    p = n.new('VectorMath', {0: wob, 1: (.5, .5, .5)}, operation='SUBTRACT').outputs[0]
    p = n.new('VectorMath', {0: p, 'Scale': .045}, operation='SCALE').outputs[0]; p = n.new('VectorMath', {0: pos, 1: p}, operation='ADD').outputs[0]
    def dabs(scale, stretch):
        q = n.new('VectorMath', {0: p, 1: stretch}, operation='MULTIPLY').outputs[0]
        c = n.new('TexVoronoi', {'Vector': q, 'Scale': scale, 'Smoothness': .35}, feature='SMOOTH_F1').outputs['Color']
        return n.new('SeparateColor', {0: c}).outputs[0]
    d1, d2 = dabs(38., (1., 1., .55)), dabs(95., (1., .6, 1.))
    tone = n.m('ADD', n.m('MULTIPLY', d1, .62), n.m('MULTIPLY', d2, .38))
    col = n.mix(n.step(tone, .22, .78), a, b)
    # masks
    soft = n.new('Bevel', {'Radius': .0035}, samples=6).outputs[0]
    dot = n.new('VectorMath', {0: soft, 1: geo.outputs['Normal']}, operation='DOT_PRODUCT').outputs['Value']
    ao = n.new('AmbientOcclusion', {'Distance': .055}, samples=8).outputs['AO']; near = n.step(ao, .15, .85)
    edge = n.m('MULTIPLY', n.step(dot, .992, .93), n.step(ao, .35, .75)); big = n.noise(pos, 13., 4., .6); fine = n.noise(p, 70., 3.)
    z = n.new('SeparateXYZ', {0: pos}).outputs[2]
    # bare metal where the paint rubbed off, a light brush stroke along the edges
    chip = n.m('MULTIPLY', n.step(n.m('ADD', edge, n.m('MULTIPLY', n.m('SUBTRACT', fine, .5), 1.5)), .50, .72), chips, True)
    bare = n.mix(d2, (.20, .19, .175), (.40, .385, .35)) if not metal else n.mix(d2, tuple(min(1, x * 1.5) for x in b), tuple(min(1, x * 1.9) for x in b))
    col = n.mix(n.m('MULTIPLY', edge, .35), col, tuple(min(1, x * 1.5 + .03) for x in b)); col = n.mix(chip, col, bare)
    # broad rust patches, more of them in corners, around chips and low on the legs
    r = n.m('ADD', n.m('ADD', big, n.m('MULTIPLY', n.m('SUBTRACT', 1., near), .20)), n.m('ADD', n.m('MULTIPLY', edge, .07), n.m('MULTIPLY', n.m('SUBTRACT', fine, .5), .16)))
    r = n.m('MULTIPLY', n.step(r, .80 - .45 * rust, .86 - .45 * rust), min(1, rust * 9))
    rc = n.mix(n.step(d2, .2, .8), (.165, .058, .026), (.360, .140, .052)); rc = n.mix(n.step(fine, .52, .68), rc, (.420, .175, .055))
    col = n.mix(r, col, rc)
    # grime in corners, dried mud at the feet
    g = n.m('MULTIPLY', n.m('SUBTRACT', 1., near), grime * .72); col = n.mix(g, col, (.052, .043, .034))
    mud = n.m('MULTIPLY', n.step(n.m('ADD', z, n.m('MULTIPLY', big, .06)), .085, .040), .75); col = n.mix(mud, col, (.115, .082, .048))
    if mat.name == 'alloy':                                         # brake dust and a breath of green in the hollow barrel
        moss = n.m('MULTIPLY', n.step(n.noise(pos, 9., 3.), .50, .62), n.m('SUBTRACT', 1., near)); col = n.mix(n.m('MULTIPLY', moss, .6), col, (.085, .110, .030))
    dirt = n.m('MAXIMUM', n.m('MAXIMUM', r, mud), g)
    ro = n.m('ADD', n.m('ADD', rough, n.m('MULTIPLY', n.m('SUBTRACT', tone, .5), .22)), n.m('MULTIPLY', dirt, .88 - rough), True)
    me = n.m('MULTIPLY', n.m('MAXIMUM', metal, n.m('MULTIPLY', chip, .65)), n.m('SUBTRACT', 1., dirt), True)
    wide = n.new('AmbientOcclusion', {'Distance': .12}, samples=8).outputs['AO']
    orm = n.new('CombineColor', {0: wide, 1: ro, 2: me}).outputs[0]
    h = n.m('ADD', n.m('MULTIPLY', r, .5), n.m('ADD', n.m('MULTIPLY', chip, -.6), n.m('MULTIPLY', d1, .35)))
    bump = n.new('Bump', {'Height': h, 'Strength': .35, 'Distance': .0011, 'Normal': soft}).outputs[0]
    out = n.new('OutputMaterial'); return {'color': n.new('Emission', {0: col}).outputs[0], 'orm': n.new('Emission', {0: orm}).outputs[0], 'normal': n.new('BsdfDiffuse', {'Normal': bump}).outputs[0]}, out


def unwrap(ob):
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, area_weight=0, scale_to_bounds=False); bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin=.0005, margin_method='FRACTION', shape_method='CONVEX'); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.zeros(len(ob.data.loops) * 2, 'f4'); ob.data.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[[l for t in ob.data.loop_triangles for l in t.loops]].reshape(-1, 3, 2)
    a, b = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; print('texture used', round(float(abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum() / 2), 2))


def bake(ob, folder, size=2048, ship=2048, spp=8):
    t = time.time(); ob.data.calc_loop_triangles(); unwrap(ob); print('unwrapped', round(time.time() - t))
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_adaptive_sampling = False; s.cycles.max_bounces = 0
    s.render.bake.margin = 6; s.render.bake.use_clear = True; s.view_settings.view_transform = 'Standard'
    made = [(m, *paint(m)) for m in ob.data.materials]; os.makedirs(folder, exist_ok=True)
    for kind in ('color', 'orm', 'normal'):
        im = bpy.data.images.new(kind, size, size, float_buffer=False); im.colorspace_settings.name = 'sRGB' if kind == 'color' else 'Non-Color'
        for m, src, out in made:
            m.node_tree.links.new(src[kind], out.inputs[0]); node = m.node_tree.nodes.new('ShaderNodeTexImage'); node.image = im; m.node_tree.nodes.active = node
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT')
        im.filepath_raw = f'{folder}/{kind}.png'; im.file_format = 'PNG'; im.save()
        a = Image.open(f'{folder}/{kind}.png').convert('RGB').resize((ship, ship), Image.BOX); a.save(f'{folder}/{kind}.png')
        print(kind, round(time.time() - t), 's', flush=True)
