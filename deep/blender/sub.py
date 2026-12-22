"""The player's submarine. Moving parts: prop, thrL, thrR, arm (with claw), lamps."""
from lib import *

reset(4)
YEL, YEL2 = rgb('#f0a512'), rgb('#d98c0a')
STEEL, DARK, TANK = rgb('#7d868b'), rgb('#22282c'), rgb('#c3c7c2')
RED, WARM, LAMP = rgb('#ff3018'), rgb('#ff9a3a'), rgb('#fff0c8')
STRIPE = rgb('#1c2226')

# hull
b = MB()
prof = [(.02, -4.6), (.3, -4.5), (.55, -3.9), (.76, -3.4), (.945, -2.91), (.95, -2.89), (1.095, -2.36), (1.1, -2.34), (1.22, -1.8), (1.29, -1.2), (1.32, -.6),
        (1.32, 0), (1.32, .7), (1.32, 1.4), (1.27, 2.1), (1.2, 2.35)]
hullcol = lambda p: STRIPE if -2.9 < p.y < -2.35 else mix(YEL2, YEL, .5 + p.z)
b.lathe(prof, R_Y, hullcol, 40)
b.box((.16, 1.5, 1.5), (0, -3.7, .95), (-.35, 0, 0), YEL)
b.box((3.6, 1.0, .1), (0, -3.8, 0), col=YEL)
b.box((.14, 1.1, 1.1), (0, -3.8, -.8), (.3, 0, 0), YEL)
b.lathe([(.86, .95), (.78, 1.3), (.72, 1.7), (.68, 2.05), (.6, 2.12), (.02, 2.13)], Matrix.Translation((0, -.1, 0)), YEL, 32)
hull = b.obj('hull', 'paint', .025)

# frames, rails, skids, thruster rings
b = MB()
for y, r in ((-1.8, 1.24), (-.6, 1.33), (.6, 1.33), (1.6, 1.32)):
    b.lathe([(r - .02, y - .07), (r + .05, y - .05), (r + .05, y + .05), (r - .02, y + .07)], R_Y, STEEL, 40)
b.lathe([(1.16, 2.22), (1.34, 2.27), (1.36, 2.5), (1.12, 2.54)], R_Y, STEEL, 40)
for i in range(16):
    a = i * math.pi / 8
    b.ball(.05, (1.24 * math.cos(a), 2.52, 1.24 * math.sin(a)), n=6, col=DARK)
b.cone(.5, .5, .12, (0, -.1, 2.17), n=24, col=STEEL)
b.cone(.3, .3, .1, (0, -.1, 2.26), n=16, col=DARK)
b.tube((.35, -.5, 2.0), (.35, -.5, 3.1), .03, col=STEEL)
b.tube((-.3, -.45, 2), (-.3, -.45, 2.8), .05, col=STEEL)
b.tube((-.3, -.45, 2.78), (-.3, -.18, 2.82), .07, col=DARK)
for s in (-1, 1):
    b.path([(s * 1.25, -2.3, -1.62), (s * 1.25, -2, -1.75), (s * 1.25, 2.2, -1.75), (s * 1.22, 2.6, -1.68), (s * 1.18, 2.9, -1.42)], .09, STEEL)
    for y in (-1.6, 0, 1.6):
        b.tube((s * 1.25, y, -1.75), (s * .95, y, -.85), .06, col=STEEL)
    b.lathe([(.5, -.35), (.57, -.3), (.57, .3), (.5, .35), (.46, .3), (.46, -.3), (.5, -.35)],
            Matrix.Translation((s * 1.9, -2.2, .15)) @ R_Y, STEEL, 24)
    b.tube((s * 1.0, -2.2, .1), (s * 1.45, -2.2, .15), .12, col=STEEL)
    b.box((.9, .06, .06), (s * 1.9, -2.42, .15), col=DARK)
    b.tube((s * 1.12, -1.2, .95), (s * 1.12, 1.6, .95), .03, col=STEEL)
    for y in (-1.1, .2, 1.5):
        b.tube((s * 1.12, y, .95), (s * .98, y, .85), .025, col=STEEL, n=6)
b.lathe([(.95, -.28), (1.03, -.2), (1.03, .2), (.95, .25), (.9, .2), (.9, -.2), (.95, -.28)],
        Matrix.Translation((0, -4.7, 0)) @ R_Y, STEEL, 32)
for k in range(4):
    a = k * math.pi / 2 + .78
    b.tube((.2 * math.cos(a), -4.45, .2 * math.sin(a)), (.93 * math.cos(a), -4.6, .93 * math.sin(a)), .04, col=STEEL, n=6)
b.tube((-1.1, 1.9, 1.25), (1.1, 1.9, 1.25), .05, col=STEEL)
for x in (-.95, -.35, .35, .95):
    b.tube((x, 1.72, 1.45), (x, 2.1, 1.42), .13, .19, col=DARK, n=16)
    b.tube((x, 1.9, 1.2), (x, 1.9, 1.35), .04, col=STEEL, n=6)
for y in (-1.2, 0, 1.1):
    for s in (-1, 1):
        b.lathe([(.2, -.02), (.29, -.02), (.28, .09), (.2, .09)],
                Matrix.Translation((s * 1.26, y, .35)) @ Matrix.Rotation(s * math.pi / 2 * .83, 4, 'Y'), STEEL, 20)
b.cone(.12, .12, .5, (.95, 2.15, -1.05), (1.2, 0, 0), STEEL, 12)
frame = b.obj('frame', 'metal', .01)

b = MB()
for s in (-1, 1):
    b.lathe([(.02, -2.2), (.2, -2.15), (.33, -1.9), (.33, 1.5), (.2, 1.77), (.02, 1.82)], Matrix.Translation((s * 1.38, 0, -.85)) @ R_Y,
            lambda p: RED if 1.1 < p.y < 1.45 else TANK, 20)
tanks = b.obj('tanks', 'paint')

b = MB()
for y in (-1.2, 0, 1.1):
    for s in (-1, 1):
        b.cone(.2, .2, .06, (s * 1.28, y, .35), (0, math.pi / 2 * s * .83, 0), WARM, 20)
b.ball(.13, (0, 2.42, .55), col=WARM)
ports = b.obj('ports', 'glow')
b = MB()
for x in (-.95, -.35, .35, .95):
    b.ball(.15, (x, 2.11, 1.42), (1, .4, 1), LAMP)
lamps = b.obj('lamps', 'glow')
b = MB()
b.ball(.07, (.35, -.5, 3.14), col=RED, n=8)
b.ball(.06, (0, -4.3, 1.78), col=RED, n=8)
beacon = b.obj('beacon', 'glow')

b = MB()
b.lathe([(1.13 * math.cos(a * math.pi / 24), 2.45 + 1.1 * math.sin(a * math.pi / 24)) for a in range(13)], R_Y, rgb('#9fe6ff'), 32)
dome = b.obj('dome', 'glass')
b = MB()       # cockpit behind the glass, with a small pilot
b.lathe([(1.12, 2.3), (.02, 2.31)], R_Y, DARK, 24)
b.box((1.5, .4, .4), (0, 2.65, -.55), (.4, 0, 0), DARK)
b.box((.6, .3, .8), (0, 2.42, -.1), col=rgb('#5a3b26'))
b.ball(.3, (0, 2.62, -.12), (1, .8, 1.1), rgb('#2c6fa0'))
b.ball(.2, (0, 2.68, .33), col=rgb('#e0b090'))
b.ball(.215, (0, 2.64, .37), (1, 1, .9), rgb('#d04a28'))
cock = b.obj('cockpit', 'skin')


def blades(n, r, w, y, x=0, z=0):
    b = MB()
    b.lathe([(.02, .28), (.1, .24), (.16, .1), (.16, -.12), (.02, -.14)][::-1], Matrix.Translation((x, y, z)) @ R_Y, DARK, 14)
    for k in range(n):
        a = k * 2 * math.pi / n
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(-a, 4, 'Y')
        b.sheet(lambda u, v: M @ V((.1 + u * (r - .1), (v - .5) * w * .8 * (.6 + u * .4), (v - .5) * w * (.7 + u * .9))), 4, 2, STEEL)
    return b.obj('prop', 'metal', solid=.035)


prop = blades(5, .86, .34, -4.75)
tl, tr = blades(4, .44, .2, -2.2, -1.9, .15), blades(4, .44, .2, -2.2, 1.9, .15)

b = MB()
b.tube((.95, 2.2, -1.1), (1.5, 3.1, -1.5), .09, col=YEL)
b.ball(.14, (1.5, 3.1, -1.5), col=DARK)
b.tube((1.5, 3.1, -1.5), (1.15, 4.1, -1.15), .07, col=YEL)
b.ball(.12, (1.15, 4.1, -1.15), col=DARK)
arm = b.obj('arm', 'paint')
claws = []
for s in (-1, 1):
    b = MB()
    b.path([(1.15, 4.1, -1.15), (1.15 + s * .19, 4.35, -1.15), (1.15 + s * .16, 4.52, -1.15), (1.15 + s * .04, 4.68, -1.15)],
           lambda t: .05 - .035 * t, STEEL, 6)
    claws.append(b.obj('claw' + 'LR'[s > 0], 'metal'))

objs = [hull, frame, tanks, ports, lamps, beacon, dome, cock, prop, tl, tr, arm] + claws
finish(objs, ao=1.2, strength=.85)
pivot(prop, (0, -4.75, 0))
pivot(tl, (-1.9, -2.2, .15))
pivot(tr, (1.9, -2.2, .15))
for o in [arm] + claws:
    pivot(o, (.95, 2.2, -1.1) if o is arm else (1.15, 4.1, -1.15))
prop.name, tl.name, tr.name = 'prop', 'thrL', 'thrR'
bpy.context.view_layer.update()
for c in claws:
    mw = c.matrix_world.copy()
    c.parent = arm
    c.matrix_world = mw
group('sub', [o for o in objs if o not in claws])
done('sub')
