"""What a street is made of. K collects shapes per material; js/stage.js gives every material name its texture.
Textured by place in the world: asphalt concrete brick tile slab metal corr wood plaster (the colour is multiplied).
plain (no texture, alpha = how metallic), glow (shines), window / decal (pictures with their own places), fence (chain link), ground (the floor, can be wet), glass."""
import math
import os
import random

import bpy
from mathutils import Matrix, Vector as V

import lib
from lib import MB, rgb, mix, noise
from slim import slim

SIZE = dict(asphalt=2.4, concrete=2.6, brick=1.5, tile=.62, slab=1.8, metal=1.6, corr=1.4, wood=1.1, plaster=3.0, ground=2.4)
OWN = ('window', 'decal', 'fence')
KEEP = OWN + ('ground', 'leaf', 'cloth')   # their faces look the right way already, or can be seen from both sides
FONTS = os.environ.get('FONTS', '.')
OUT = os.path.normpath(os.path.join(lib.HERE, '..', 'models'))
R = random.Random(4)


def shade(c, k):
    c = rgb(c) if isinstance(c, str) else c
    return tuple(x * k for x in c[:3]) + (c[3],)


class K:
    def __init__(s):
        s.m = {}

    def __getitem__(s, n):
        if n not in s.m:
            b = s.m[n] = MB(keep=n in KEEP or '@' in n)
            b.uv = b.bm.loops.layers.uv.new('UVMap')
        return s.m[n]

    def box(s, mat, size, loc, col='#ffffff', rot=(0, 0, 0), a=0.0):
        """loc is the middle of the underside"""
        s[mat].box(size, (loc[0], loc[1], loc[2] + size[2] / 2) if not any(rot) else loc, rot, rgb(col, a) if isinstance(col, str) else col)

    def pipe(s, mat, pts, r, col='#ffffff', n=8, a=0.0):
        s[mat].path(pts, r, rgb(col, a), n)

    def rod(s, mat, p, q, r, col='#ffffff', n=8, a=0.0, r2=None):
        s[mat].tube(p, q, r, r2, rgb(col, a), n)

    def card(s, mat, w, h, loc, uv=(0, 0, 1, 1), col='#ffffff', yaw=0.0, k=1.0, tilt=0.0, a=1.0):
        """an upright picture, loc is its middle, yaw 0 looks at the camera"""
        b = s[mat]
        M = Matrix.Translation(loc) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
        f = b.bm.faces.new([b.bm.verts.new(M @ V(p)) for p in ((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2))])
        c = shade(col, k)[:3] + (a,)
        for lp, t in zip(f.loops, ((uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3]))):
            lp[b.c] = c
            lp[b.uv].uv = t

    def decal(s, i, h, loc, yaw=0.0, col='#ffffff', tilt=0.0):
        x, y = i % 4 / 4, 1 - (i // 4 + 1) / 4
        s.card('decal', h, h, loc, (x, y, x + .25, y + .25), col, yaw, tilt=tilt)

    def pane(s, w, h, loc, lit=1.0, i=None, yaw=0.0):
        i = R.randrange(8) if i is None else i
        x, y = i % 4 / 4, 1 - (i // 4 + 1) / 2
        s.card('window', w, h, loc, (x + .004, y + .006, x + .246, y + .494), '#ffffff', yaw, lit)

    def fence(s, w, h, loc, yaw=0.0, cell=.5):
        s.card('fence', w, h, (loc[0], loc[1], loc[2] + h / 2), (0, 0, w / cell, h / cell), '#b8bcc0', yaw)

    def text(s, txt, h, loc, col, k=1.0, font='big', mat='glow', yaw=0.0, depth=.02, tube=0.0, tilt=0.0):
        """letters as a mesh, loc is the middle. tube: only the outline, as a neon tube"""
        path = os.path.join(FONTS, font + '.ttf')
        cu = bpy.data.curves.new('t', 'FONT')
        cu.body, cu.font = txt, bpy.data.fonts.load(path, check_existing=True)
        cu.align_x, cu.align_y, cu.size, cu.resolution_u = 'CENTER', 'CENTER', h, 1 if tube else 2
        cu.space_line = .85
        if tube:
            cu.fill_mode, cu.bevel_depth, cu.bevel_resolution = 'NONE', tube, 0
        else:
            cu.extrude = depth
        o = bpy.data.objects.new('t', cu)
        bpy.context.collection.objects.link(o)
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(o)
        b, c = s[mat + '@'], shade(col, k)               # @: keep the sides of the faces as they are
        M = Matrix.Translation(loc) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(math.pi / 2 + tilt, 4, 'X')
        vs = [b.bm.verts.new(M @ v.co) for v in me.vertices]
        for p in me.polygons:
            try:
                f = b.bm.faces.new([vs[i] for i in p.vertices])
            except ValueError:
                continue
            for lp in f.loops:
                lp[b.c] = c

    def ground(s, x0, x1, y0, y1, col='#ffffff', n=(40, 24), z=0.0, mat='ground', fn=None):
        c = rgb(col)
        s[mat].sheet(lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + (fn(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v) if fn else 0)), *n, c)

    # ---- things ----
    def windowed(s, x, y, z, w=1.0, h=1.5, lit=0.0, frame='#d8d4c8', sill=True, yaw=0.0, i=None, bars=True):
        """a window in a wall that looks at the camera (y is the wall)"""
        d = .07
        s.pane(w, h, (x, y - .012, z + h / 2), lit if lit else .035, i)
        for a, b, p in ((w + .16, .08, (x, y - d / 2, z - .08)), (w + .16, .08, (x, y - d / 2, z + h)), ):
            s.box('plain', (a, d, b), p, frame)
        for q in (-1, 1):
            s.box('plain', (.08, d, h), (x + q * (w / 2 + .04), y - d / 2, z), frame)
        if bars:
            s.box('plain', (.04, .05, h), (x, y - .03, z), frame)
            s.box('plain', (w, .05, .04), (x, y - .03, z + h * .5), frame)
        if sill:
            s.box('concrete', (w + .3, .2, .09), (x, y - .1, z - .17), '#d0ccc4')

    def house(s, x, y, w, floors, wall='brick', col='#ffffff', lit=.35, step_x=1.9, first=3.4, fl=3.2, depth=6, win=(1.05, 1.6), frame='#cfcabd', glow=1.0, roof=True, ground_windows=False):
        h = first + floors * fl + .5
        s.box(wall, (w, depth, h), (x, y + depth / 2, 0), col)
        if roof:
            s.box('concrete', (w + .3, depth + .3, .28), (x, y + depth / 2, h), '#b8b2a8')
            s.box('concrete', (w + .14, .2, .16), (x, y - .05, first - .28), '#b8b2a8')
        n = max(1, int((w - .8) / step_x))
        for f in range(-1 if ground_windows else 0, floors):
            for i in range(n):
                on = R.random() < lit
                s.windowed(x + (i - (n - 1) / 2) * step_x, y, first + f * fl + .55, *win, glow * R.uniform(.55, 1.1) if on else 0, frame)
        return h

    def escape(s, x, y, z0, floors, fl=3.2, w=2.6, col='#3a3f45'):
        """fire escape"""
        for f in range(floors):
            z = z0 + f * fl
            s.box('metal', (w, 1.0, .05), (x, y - .5, z), col, a=.6)
            for k in range(int(w / .16) + 1):
                s.rod('plain', (x - w / 2 + k * .16, y - 1.0, z), (x - w / 2 + k * .16, y - 1.0, z + .95), .011, col, 4, .5)
            s.rod('plain', (x - w / 2, y - 1.0, z + .95), (x + w / 2, y - 1.0, z + .95), .022, col, 6, .5)
            for q in (-1, 1):
                s.rod('plain', (x + q * w / 2, y - 1.0, z + .95), (x + q * w / 2, y, z + .95), .022, col, 6, .5)
                s.rod('plain', (x + q * w / 2, y - .95, z), (x + q * w / 2, y, z - .8), .025, col, 6, .5)
            if f < floors - 1:
                a, b = (1, -1) if f % 2 else (-1, 1)
                p, q = V((x + a * w * .38, y - .75, z)), V((x + b * w * .3, y - .75, z + fl))
                for o in (0, .45):
                    s.rod('metal', p + V((0, o, 0)), q + V((0, o, 0)), .03, col, 6)
                for k in range(1, 12):
                    c = p.lerp(q, k / 12)
                    s.box('metal', (.2, .45, .025), (c.x, c.y + .22, c.z), col)

    def bin(s, x, y, col='#2f5a46', yaw=0.0, w=1.7, h=1.15):
        M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(yaw, 4, 'Z')
        b = s['metal']
        b.box((w, .95, h), (0, 0, h / 2 + .12), col=rgb(col), M=M)
        b.box((w + .1, 1.02, .07), (0, 0, h + .13), col=shade(col, .8), M=M)
        b.box((w + .04, .5, .06), (0, -.28, h + .2), (.12, 0, 0), shade(col, .55), M)
        for k in (-.3, .3):
            b.box((.07, 1.0, h * .8), (k * w, 0, h / 2 + .12), col=shade(col, .8), M=M)
        for i in (-1, 1):
            for j in (-1, 1):
                s['plain'].cone(.07, .07, .05, (i * w * .42, j * .35, .07), (math.pi / 2, 0, 0), rgb('#1a1a1c'), 10, M)

    def bag(s, x, y, r=.32, col='#17181b'):
        o = V((R.random() * 9, 0, 0))
        s['plain'].ico(r, (x, y, r * .72), 3, rgb(col, .25), fn=lambda p: V((p.x, p.y, p.z * .85)) * (1 + .22 * noise.noise(p * 5 + o) + .1 * noise.noise(p * 12 + o)) + V((0, 0, .12 * max(0, p.z / r) ** 6)))

    def crate(s, x, y, z=0, w=.8, h=.6, d=.6, col='#c8a878', yaw=0.0):
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z')
        b = s['wood']
        b.box((w - .06, d - .06, h - .04), (0, 0, h / 2), col=shade(col, .55), M=M)
        for k in range(4):
            for q in (-1, 1):
                b.box((w, .025, h / 4 - .025), (0, q * (d / 2 - .012), (k + .5) * h / 4), col=rgb(col), M=M)
                b.box((.025, d, h / 4 - .025), (q * (w / 2 - .012), 0, (k + .5) * h / 4), col=rgb(col), M=M)
        for i in (-1, 1):
            for j in (-1, 1):
                b.box((.06, .03, h), (i * (w / 2 - .05), j * (d / 2 + .006), h / 2), col=shade(col, .85), M=M)

    def drum(s, x, y, col='#2f5f9a', r=.29, h=.88, z=0):
        s['metal'].lathe([(0, z), (r, z), (r, z + h * .32), (r + .015, z + h * .335), (r, z + h * .35), (r, z + h * .65), (r + .015, z + h * .665), (r, z + h * .68), (r, z + h), (r - .025, z + h), (r - .03, z + h - .03), (0, z + h - .03)], Matrix.Translation((x, y, 0)), rgb(col), 24)

    def lamp(s, x, y, h=4.6, arm=1.0, col='#2e3236', light='#ffd9a0', k=3.0, side=-1):
        s.rod('plain', (x, y, 0), (x, y, .5), .1, col, 12, .5)
        s.pipe('plain', [(x, y, .4), (x, y, h * .7), (x, y, h - .3), (x, y + side * arm * .35, h), (x, y + side * arm, h + .04)], .05, col, 10, .5)
        s.box('plain', (.26, .62, .1), (x, y + side * (arm + .2), h - .01), col, a=.5)
        s['glow'].box((.19, .5, .03), (x, y + side * (arm + .2), h - .025), col=shade(light, k))

    def bulbs(s, a, b, n, sag=.5, col='#ffcf8a', k=2.2, r=.045):
        a, b = V(a), V(b)
        pts = [a.lerp(b, i / 24) - V((0, 0, sag * 4 * (i / 24) * (1 - i / 24))) for i in range(25)]
        s.pipe('plain', pts, .008, '#18181a', 4)
        for i in range(n):
            t = (i + .5) / n
            p = a.lerp(b, t) - V((0, 0, sag * 4 * t * (1 - t)))
            s.rod('plain', p, p - V((0, 0, .07)), .018, '#18181a', 6)
            s['glow'].ball(r, p - V((0, 0, .07 + r)), (1, 1, 1.15), shade(col, k), 8)

    def cable(s, a, b, sag=.4, r=.014, col='#141416'):
        a, b = V(a), V(b)
        s.pipe('plain', [a.lerp(b, i / 16) - V((0, 0, sag * 4 * (i / 16) * (1 - i / 16))) for i in range(17)], r, col, 5)

    def container(s, x, y, z, col, l=6.1, yaw=0.0, ends=True):
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z')
        w, h = 2.44, 2.6
        b, m = s['corr'], s['metal']
        b.box((l - .2, w - .12, h - .2), (0, 0, h / 2), col=rgb(col), M=M)
        e = shade(col, .85)
        for q in (-1, 1):
            for p in (-1, 1):
                m.box((.16, .16, h), (p * (l / 2 - .08), q * (w / 2 - .08), h / 2), col=e, M=M)
                m.box((l, .13, .15), (0, q * (w / 2 - .065), h / 2 + p * (h / 2 - .075)), col=e, M=M)
                m.box((.13, w, .15), (p * (l / 2 - .065), 0, h / 2 + q * (h / 2 - .075)), col=e, M=M)
        if ends:
            for q in (-.55, .55):
                for k in (-.25, .25):
                    m.tube(M @ V((l / 2 + .03, q + k, .2)), M @ V((l / 2 + .03, q + k, h - .2)), .022, None, rgb('#b8bcc0'), 6)

    def ac(s, x, y, z):
        s.box('metal', (.85, .4, .6), (x, y - .2, z), '#c4c6c4')
        s['plain'].cone(.22, .22, .02, (x - .12, y - .41, z + .3), (math.pi / 2, 0, 0), rgb('#26282a'), 16)
        for i in range(5):
            s.box('plain', (.5, .02, .012), (x - .12, y - .43, z + .12 + i * .09), '#8a8c8a')

    def tree(s, x, y, h=5, col=('#3f5a2c', '#6a7d3a'), seed=1):
        r = random.Random(seed)
        top = []
        s.pipe('wood', [(x, y, 0), (x + .05, y, h * .3), (x - .05, y + .05, h * .55)], lambda t: .13 - .05 * t, '#6a5a48', 8)
        for i in range(7):
            a, d = i * 2.4 + r.random(), r.uniform(.6, 1.3)
            p = V((x + math.cos(a) * d, y + math.sin(a) * d * .8, h * r.uniform(.62, .95)))
            s.pipe('wood', [(x, y, h * .4), (V((x, y, h * .55)) + p) / 2, p], lambda t: .055 - .04 * t, '#6a5a48', 5)
            top.append(p)
        b = s['leaf']
        A, B = rgb(col[0]), rgb(col[1])
        for p in top:
            for _ in range(75):
                q = p + V((r.gauss(0, .42), r.gauss(0, .42), r.gauss(0, .3)))
                M = Matrix.Translation(q) @ Matrix.Rotation(r.random() * 6.3, 4, 'Z') @ Matrix.Rotation(r.uniform(-1, 1), 4, 'X')
                c, z = mix(A, B, r.random()), r.uniform(.07, .13)
                b.quad([M @ V(v) for v in ((-z, 0, 0), (0, -z * .5, 0), (z, 0, 0), (0, z * .5, 0))], c)

    def skyline(s, y, x0, x1, hmin, hmax, col, lit=.25, k=.8, win='#ffcf90', seed=2, w=(5, 11), step_=(1.5, 1.9)):
        """far houses: dark boxes with small lit windows"""
        r = random.Random(seed)
        x = x0
        while x < x1:
            ww, h = r.uniform(*w), r.uniform(hmin, hmax)
            c = shade(col, r.uniform(.75, 1.2))
            s['plain'].box((ww, 4, h), (x + ww / 2, y + 2, h / 2), col=c)
            if r.random() < .5:
                s['plain'].box((ww * .4, 2, h * .12), (x + ww * r.uniform(.3, .7), y + 2, h * 1.05), col=c)
            nx, nz = int(ww / step_[0]), int(h / step_[1])
            for i in range(nx):
                for j in range(1, nz):
                    if r.random() < lit:
                        px, pz = x + (i + .5) * ww / nx, j * step_[1]
                        s['glow'].quad([(px - .35, y - .03, pz), (px + .35, y - .03, pz), (px + .35, y - .03, pz + .8), (px - .35, y - .03, pz + .8)], shade(win, k * r.uniform(.35, 1)))
            x += ww + r.uniform(-.2, .8)


def export(name, groups, ao=1.6, strength=.7):
    """bakes the shadows in the corners, lays the textures and writes models/place_<name>.glb. groups: {'': K, 'train': K}, a named group can move in the game"""
    objs, bake = [], []
    for g, k in groups.items():
        for m, b in k.m.items():
            m = m.rstrip('@')
            o = b.obj(f'{g}_{m}' if g else m, m)
            me, sz = o.data, SIZE.get(m)
            if sz:
                uv = me.uv_layers['UVMap'].data
                for p in me.polygons:
                    n = p.normal
                    ax = max(range(3), key=lambda i: abs(n[i]))
                    for li in p.loop_indices:
                        c = me.vertices[me.loops[li].vertex_index].co
                        uv[li].uv = V((c.y, c.z) if ax == 0 else (c.x, c.z) if ax == 1 else (c.x, c.y)) / sz
            elif m not in OWN:
                me.uv_layers.remove(me.uv_layers['UVMap'])
            objs.append(o)
            if m not in ('glow', 'leaf') + OWN:
                bake.append(o)
    lib.finish(bake, ao=ao, strength=strength, ground=None, rays=14)
    for o in objs:
        if o.data.materials[0].name == 'glow':       # the file holds at most 1, js/stage.js multiplies with 5 again
            for d in o.data.color_attributes['Col'].data:
                d.color = [v / 5 for v in d.color]
        o.data.color_attributes.active_color = o.data.color_attributes['Col']
        o.data.color_attributes.render_color_index = 0
    path = os.path.join(OUT, f'place_{name}.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=False, export_vertex_color='ACTIVE', export_texcoords=True,
                              export_animations=False, export_materials='EXPORT', export_lights=False, export_cameras=False)
    slim(path)
    print(f'{name}  {os.path.getsize(path) / 1024:.0f} KB  {lib.tris(objs)} triangles', {o.name: lib.tris([o]) for o in objs})
