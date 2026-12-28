"""Painted metal: node materials (dabs of colour, worn edges, rust, grime) and their baking into three pictures."""
import bpy, os, time
import numpy as np
from PIL import Image
#        two colours and a faded one, metal, rough, rust, chips (bare metal at edges), grime
LOOK = {
    'red':    ('a0442f', 'c2603f', 'e09c7c', 0, .66, .34, .8, .6),
    'cream':  ('cfb68c', 'e6cfa4', 'f0dfbe', 0, .60, .33, 1.0, .7),
    'ochre':  ('bb8630', 'd6a245', 'e6c176', 0, .60, .33, 1.0, .7),
    'steel':  ('5a5856', '76716c', '928a80', .20, .60, .26, .7, .5),
    'iron':   ('70452f', '8f6143', 'ab7e58', 0, .80, .40, .3, .5),
    'alloy':  ('9fa19d', 'b9b9b1', 'd2cfc3', .22, .50, .20, .5, .7),
    'chrome': ('b2b4b2', 'ccccc4', 'dedcd0', .80, .28, .12, .3, .5),
    'rubber': ('2a2828', '3a3735', '4a4541', 0, .85, 0, .15, .4),
    'brass':  ('a37a3a', 'c49a52', 'd8b878', .60, .40, .10, .4, .6),
    'wood':   ('6e3b25', '8d5034', 'a56a48', 0, .75, 0, .5, .5),
    'moss':   ('5f7a2a', '7d9636', 'a3b84a', 0, .95, 0, 0, .85),
    'wire_red':   ('9c2f24', 'b8402f', 'c85a44', 0, .55, 0, .1, .4),
    'wire_ochre': ('bf8424', 'd69c34', 'e0b050', 0, .55, 0, .1, .4),
    'wire_black': ('2a2829', '383536', '454141', 0, .55, 0, .1, .4),
    'wire_teal':  ('2d6660', '3c7d76', '55948a', 0, .55, 0, .1, .4),
    'darkglass':  ('12151a', '1e252e', '3a4a58', 0, .12, 0, 0, .1),
}
lin = lambda h: tuple((lambda c: c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))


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
    a, b, c, metal, rough, rust, chips, grime = LOOK.get(mat.name, LOOK['darkglass']); a, b, c = lin(a), lin(b), lin(c)
    mat.use_nodes = True; n = Nodes(mat.node_tree); geo = n.new('NewGeometry'); pos = geo.outputs['Position']; own = n.new('Attribute', attribute_name='own').outputs['Vector']
    vec = lambda op, x, y: n.new('VectorMath', {0: x, ('Scale' if op == 'SCALE' else 1): y}, operation=op).outputs[0]
    # flat brush strokes with square ends, laid along each part; the edge is a little unsteady
    wob = vec('SCALE', vec('SUBTRACT', n.new('TexNoise', {'Vector': own, 'Scale': 60., 'Detail': 3.}).outputs[1], (.5, .5, .5)), .010); p = vec('ADD', own, wob)
    def dabs(scale, stretch):
        q = n.new('TexVoronoi', {'Vector': vec('MULTIPLY', p, stretch), 'Scale': scale, 'Randomness': .85}, feature='F1', distance='CHEBYCHEV').outputs['Color']
        return n.new('SeparateColor', {0: q}).outputs[0]
    d1, d2, d3 = dabs(24., (.6, 1.1, .7)), dabs(75., (.4, 1.2, 1.)), dabs(60., (1.2, 1.2, .35))
    col = n.mix(n.step(d1, .44, .50), a, b); col = n.mix(n.m('MULTIPLY', n.step(d1, .80, .83), .8), col, c)
    col = n.mix(n.m('MULTIPLY', n.step(d2, .70, .74), .45), col, b); col = n.mix(n.m('MULTIPLY', n.step(d2, .30, .26), .40), col, a); col = n.mix(n.m('MULTIPLY', n.step(d3, .90, .93), .5), col, c); tone = d1
    # masks
    soft = n.new('Bevel', {'Radius': .003}, samples=6).outputs[0]
    dot = n.new('VectorMath', {0: soft, 1: geo.outputs['Normal']}, operation='DOT_PRODUCT').outputs['Value']
    ao = n.new('AmbientOcclusion', {'Distance': .055}, samples=8).outputs['AO']; near = n.step(ao, .15, .85)
    edge = n.m('MULTIPLY', n.step(dot, .992, .94), n.step(ao, .35, .70)); big = n.noise(pos, 13., 3., .55); fine = n.noise(p, 70., 2.)
    z = n.new('SeparateXYZ', {0: pos}).outputs[2]; top = n.new('SeparateXYZ', {0: geo.outputs['Normal']}).outputs[2]
    # a light line along the edges, paint rubbed off in short pieces
    chip = n.m('MULTIPLY', n.m('MULTIPLY', n.step(edge, .40, .60), n.step(d2, .62, .68)), chips, True)
    bare = lin('8d8478') if not metal else tuple(min(1, x * 1.25) for x in c)
    col = n.mix(n.m('MULTIPLY', n.step(edge, .25, .60), .60), col, tuple(min(1, x * 1.12 + .02) for x in c)); col = n.mix(chip, col, bare)
    # rust: brown strokes with clear edges and runs that go straight down
    r = n.m('ADD', n.m('ADD', big, n.m('MULTIPLY', n.m('SUBTRACT', 1., near), .16)), n.m('MULTIPLY', n.m('SUBTRACT', d2, .5), .16))
    r = n.m('MULTIPLY', n.step(r, .80 - .45 * rust, .825 - .45 * rust), min(1, rust * 9))
    rc = n.mix(n.step(d2, .48, .54), lin('7a4a33'), lin('9a6544')); col = n.mix(n.m('MULTIPLY', r, .88), col, rc)
    run = n.m('MULTIPLY', n.step(n.noise(vec('MULTIPLY', pos, (1., 1., .10)), 150., 2.), .655, .685), n.step(n.noise(pos, 26., 2.), .50, .56)); run = n.m('MULTIPLY', run, .55 if rust else 0.); col = n.mix(run, col, lin('5e4030'))
    # shade in corners, dried mud at the feet, a breath of moss on what looks up
    g = n.m('MULTIPLY', n.step(ao, .52, .20), grime * .8); col = n.mix(g, col, lin('3a3230') if mat.name != 'moss' else lin('3c5226'))
    mud = n.m('MULTIPLY', n.step(n.m('ADD', z, n.m('MULTIPLY', n.m('ADD', big, d2), .03)), .068, .062), .8); col = n.mix(mud, col, n.mix(n.step(d2, .5, .55), lin('6b5238'), lin('86694a')))
    if rust and not metal > .5:
        green = n.m('MULTIPLY', n.step(top, .35, .55), n.step(n.m('ADD', n.noise(pos, 17., 3.), n.m('MULTIPLY', d2, .06)), .625, .645)); col = n.mix(n.m('MULTIPLY', green, .85), col, n.mix(n.step(d2, .5, .55), lin('6d852f'), lin('8fa440')))
    dirt = n.m('MAXIMUM', n.m('MAXIMUM', r, mud), g)
    ro = n.m('ADD', n.m('ADD', rough, n.m('MULTIPLY', n.m('SUBTRACT', tone, .5), .22)), n.m('MULTIPLY', dirt, .88 - rough), True)
    me = n.m('MULTIPLY', n.m('MAXIMUM', metal, n.m('MULTIPLY', chip, .65)), n.m('SUBTRACT', 1., dirt), True)
    wide = n.new('AmbientOcclusion', {'Distance': .12}, samples=8).outputs['AO']
    orm = n.new('CombineColor', {0: wide, 1: ro, 2: me}).outputs[0]
    h = n.m('ADD', n.m('MULTIPLY', r, .5), n.m('ADD', n.m('MULTIPLY', chip, -.6), n.m('MULTIPLY', d1, .35)))
    bump = n.new('Bump', {'Height': h, 'Strength': .25, 'Distance': .0006, 'Normal': soft}).outputs[0]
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
