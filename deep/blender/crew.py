"""You inside your base: a diver without the helmet. Every limb is its own object, js/inside.js moves them.
Looks towards -Y, 2.2 tall, standing on z = 0."""
from lib import *

reset(3)
SUIT, SUIT2, DARK = rgb('#f0a512'), rgb('#c87f0c'), rgb('#22282c')
STEEL, SKIN, HAIR = rgb('#9aa4a8'), rgb('#e0a27c'), rgb('#3a2418')
WHITE, CYAN, RED = rgb('#f2f4f0'), rgb('#5ae8ff'), rgb('#e2502c')
objs = {}


def part(name, at, **mats):
    objs[name] = [(b.obj(f'{name}_{m}', m, .012 if m in ('paint', 'metal') else 0), at) for m, b in mats.items()]


# body
p, m, g = MB(), MB(), MB()
p.lathe([(.02, .84), (.24, .86), (.29, .95), (.27, 1.08), (.3, 1.3), (.31, 1.42), (.24, 1.54), (.13, 1.58)], Matrix.Diagonal((1.12, .82, 1, 1)), SUIT, 24)
m.lathe([(.275, 1.0), (.31, 1.01), (.31, 1.08), (.275, 1.09)], Matrix.Diagonal((1.12, .84, 1, 1)), DARK, 24)
m.box((.12, .05, .09), (0, -.262, 1.045), col=STEEL)
m.lathe([(.16, 1.54), (.245, 1.53), (.26, 1.58), (.24, 1.64), (.16, 1.64)], None, STEEL, 24)
for i in range(8):
    a = i * math.pi / 4
    m.ball(.022, (.25 * math.cos(a), .25 * math.sin(a), 1.585), col=DARK, n=6)
p.box((.2, .03, .12), (.13, -.255, 1.33), (.08, 0, 0), WHITE)
g.ball(.025, (.13, -.28, 1.33), col=CYAN, n=8)
for s in (-1, 1):
    m.box((.06, .03, .5), (s * .15, -.24, 1.3) if s < 0 else (s * .24, -.2, 1.3), (.06, 0, 0), DARK)
    p.lathe([(.02, .98), (.1, 1.0), (.115, 1.06), (.115, 1.42), (.09, 1.5), (.03, 1.53)], Matrix.Translation((s * .13, .29, 0)), RED, 16)
    m.tube((s * .13, .29, 1.52), (s * .13, .29, 1.6), .035, col=STEEL)
m.tube((-.13, .29, 1.59), (.13, .29, 1.59), .025, col=DARK)
part('m_body', (0, 0, .9), paint=p, metal=m, glow=g)

# head
s_, h, d = MB(), MB(), MB()
s_.ball(.235, (0, 0, 1.86), (.96, .95, 1.05), SKIN, 24)
s_.ball(.038, (0, -.232, 1.84), col=SKIN, n=10)
for s in (-1, 1):
    s_.ball(.055, (s * .23, .01, 1.85), (.5, 1, 1.2), SKIN, 10)
    d.ball(.034, (s * .085, -.207, 1.89), (1, .5, 1.25), rgb('#101418'), 10)
    h.box((.085, .025, .02), (s * .088, -.225, 1.955), (0, s * -.12, 0), HAIR)
d.path([(-.06, -.212, 1.765), (0, -.222, 1.748), (.06, -.212, 1.765)], .011, rgb('#7a3a2a'), 6)
h.ball(.25, (0, .035, 1.905), (1, .98, 1.02), HAIR, 24)
bm = h.bm                                        # cut the hair away from the face
import bmesh
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < 1.93 - .5 * f.calc_center_median().y - (.0 if f.calc_center_median().y < 0 else .12) and len(f.verts) > 2 and abs(f.calc_center_median().z - 1.955) > .03], context='FACES')
h.path([(-.2, -.1, 2.03), (-.05, -.18, 2.1), (.1, -.17, 2.09), (.2, -.08, 2.02)], lambda t: .075 * math.sin(.4 + t * 2.4), HAIR, 8)
part('m_head', (0, 0, 1.62), skin=s_, wood=h, paint=d)

for s, S in ((1, 'L'), (-1, 'R')):
    p, m = MB(), MB()                            # upper arm, forearm with glove
    p.ball(.125, (s * .355, 0, 1.44), col=SUIT, n=14)
    p.tube((s * .36, 0, 1.44), (s * .4, 0, 1.17), .1, .085, SUIT, 14)
    part('m_arm' + S, (s * .35, 0, 1.44), paint=p)
    p, m = MB(), MB()
    p.ball(.088, (s * .4, 0, 1.17), col=SUIT2, n=12)
    p.tube((s * .4, 0, 1.17), (s * .4, 0, .95), .085, .075, SUIT, 14)
    m.lathe([(.075, -.03), (.095, -.02), (.095, .02), (.075, .03)], Matrix.Translation((s * .4, 0, .96)), STEEL, 16)
    m.ball(.088, (s * .4, -.01, .87), (.85, 1, 1.15), DARK, 12)
    m.ball(.04, (s * .35, -.07, .88), col=DARK, n=8)
    part('m_fore' + S, (s * .4, 0, 1.17), paint=p, metal=m)
    p, m = MB(), MB()                            # thigh, shin with boot
    p.tube((s * .135, 0, .92), (s * .145, 0, .5), .135, .11, SUIT, 16)
    m.box((.03, .17, .16), (s * .255, 0, .72), (0, s * .03, 0), DARK)
    part('m_leg' + S, (s * .135, 0, .9), paint=p, metal=m)
    p, m = MB(), MB()
    p.ball(.112, (s * .145, 0, .5), col=SUIT2, n=14)
    p.tube((s * .145, 0, .5), (s * .15, 0, .17), .11, .095, SUIT, 16)
    m.lathe([(.1, .16), (.125, .17), (.125, .25), (.1, .26)], Matrix.Translation((s * .15, 0, 0)), STEEL, 16)
    m.ball(.13, (s * .15, -.05, .1), (.9, 1.5, .8), DARK, 16)
    m.box((.22, .38, .05), (s * .15, -.055, .025), col=rgb('#101416'))
    part('m_shin' + S, (s * .145, 0, .5), paint=p, metal=m)

finish([o for v in objs.values() for o, _ in v], ao=.35, strength=.6)
root = bpy.data.objects.new('man', None)
bpy.context.collection.objects.link(root)
E_ = {}
PAR = {'m_head': 'm_body', 'm_armL': 'm_body', 'm_armR': 'm_body', 'm_foreL': 'm_armL', 'm_foreR': 'm_armR', 'm_shinL': 'm_legL', 'm_shinR': 'm_legR'}
AT = {k: V(v[0][1]) for k, v in objs.items()}
for k in ('m_body', 'm_head', 'm_armL', 'm_armR', 'm_foreL', 'm_foreR', 'm_legL', 'm_legR', 'm_shinL', 'm_shinR'):
    pa = PAR.get(k)
    E_[k] = group(k, [o for o, _ in objs[k]], AT[k] - (AT[pa] if pa else V((0, 0, 0))), E_[pa] if pa else root)
done('crew')
