"""People, horses and everything that attacks. Figures look towards +X, stand on z = 0 and are made of parts that the game moves."""
from lib import *

reset(3)
SKIN, HAIR = rgb('#e2a67e'), rgb('#4a2c1a')
IRON, STEEL, BRASS = rgb('#3c4147', .6), rgb('#98a1a8', .8), rgb('#d9a13c', .9)
WOOD, WOOD2, BLACK, WHITE = rgb('#9a6a3e'), rgb('#6f4a2b'), rgb('#24262a'), rgb('#f2eee2')


def man(name, coat, coat2, trousers, boots, skin=SKIN, hat=None, hatc=BLACK, scarf=None, beard=None, tool=None, big=1.0, apron=None, mask=None, hair=HAIR, xbow=False, dead=None, spade=False):
    """1.8 tall. Joints: hips .92, neck 1.5, shoulders 1.4, elbows 1.12, knees .48"""
    P, w = {}, big
    b = MB()
    b.lathe([(.02, .8), (.23, .82), (.25, .95), (.23, 1.05), (.27, 1.28), (.26, 1.42), (.14, 1.52), (.02, 1.54)], Matrix.Diagonal((.82 * w, 1.05 * w, 1, 1)), coat, 16)
    b.lathe([(.24, .72), (.255, .9), (.24, .98)], Matrix.Diagonal((.86 * w, 1.07 * w, 1, 1)), coat2, 16)
    b.lathe([(.235, .96), (.262, .97), (.262, 1.04), (.235, 1.05)], Matrix.Diagonal((.86 * w, 1.06 * w, 1, 1)), WOOD2, 16)
    b.box((.04, .11, .08), (.225 * w, 0, 1.0), col=BRASS)
    for i in range(3):
        b.ball(.022, (.215 * w + .01 * i, .05, 1.14 + i * .1), col=BRASS, n=6)
    if dead:                                    # torn clothes, ribs, dirt
        for x, y, z, w_, h_ in ((.235, -.09, 1.24, .16, .2), (.24, .1, .92, .12, .16), (-.225, .06, 1.2, .2, .24)):
            b.box((.05, w_, h_), (x * w, y, z), (.2, 0, 0), dead)
        for k in range(3):
            b.box((.03, .15, .022), (.262 * w, -.09, 1.18 + k * .06), col=rgb('#e6dcc4'))
    if apron:
        b.box((.03, .34, .62), (.23 * w, 0, 1.02), col=apron)
    if scarf:
        b.lathe([(.13, 1.42), (.2, 1.44), (.2, 1.52), (.12, 1.56)], None, scarf, 14)
        b.box((.05, .1, .34), (-.2, .08, 1.34), (0, .25, 0), scarf)
    P['body'] = b
    b = MB()
    b.ball(.185, (0, 0, 1.68), (1, .95, 1.08), skin, 16)
    b.ball(.038, (.185, 0, 1.66), col=skin, n=8)
    for s in (-1, 1):
        b.ball(.028, (.165, s * .068, 1.71), (.5, .9, 1.25), rgb('#14161a'), 8)
        b.box((.02, .07, .018), (.178, s * .068, 1.765), (s * .15, 0, 0), hair)
        b.ball(.04, (0, s * .18, 1.68), (1, .5, 1.2), skin, 8)
    if dead:                                    # empty yellow eyes and an open mouth
        for s in (-1, 1):
            b.ball(.05, (.158, s * .075, 1.71), (.6, 1, 1.1), rgb('#fee761'), 8), b.box((.03, .022, .03), (.19, s * .07, 1.71), col=rgb('#a22633'))
        b.box((.06, .15, .1), (.165, 0, 1.575), col=rgb('#2a1220')), b.box((.03, .1, .025), (.196, 0, 1.615), col=rgb('#e6dcc4'))
    if mask:
        b.lathe([(.12, 1.5), (.196, 1.56), (.2, 1.66), (.17, 1.67)], None, mask, 14)
    if beard:
        b.ball(.16, (.07, 0, 1.58), (.9, .95, 1.0), beard, 12)
        b.box((.03, .14, .035), (.19, 0, 1.63), col=beard)
    b.ball(.195, (-.03, 0, 1.73), (1, .98, 1.0), hair, 14) if hat != 'none' else 0
    if hat == 'cap':
        b.lathe([(.2, 1.76), (.215, 1.8), (.23, 1.88), (.02, 1.92)], None, hatc, 16)
        b.box((.17, .26, .03), (.2, 0, 1.78), (0, .15, 0), BLACK)
        b.box((.02, .09, .05), (.215, 0, 1.84), col=BRASS)
    elif hat == 'brim':
        b.lathe([(.36, 1.8), (.37, 1.82), (.2, 1.82), (.19, 1.98), (.12, 2.04), (.02, 2.0)], None, hatc, 18)
        b.lathe([(.195, 1.83), (.206, 1.84), (.2, 1.88), (.19, 1.89)], None, scarf or WHITE, 18)
    elif hat == 'helmet':
        b.lathe([(.235, 1.72), (.23, 1.84), (.15, 1.96), (.02, 2.0)], None, STEEL, 14)
        b.lathe([(.23, 1.7), (.26, 1.71), (.26, 1.76), (.23, 1.77)], None, IRON, 14)
        for s in (-1, 1):
            b.cone(.05, .005, .24, (0, s * .26, 1.92), (s * -.7, 0, 0), WHITE, 8)
    elif hat == 'hood':
        b.ball(.225, (-.03, 0, 1.71), (1, 1, 1.1), hatc, 14)
        b.ball(.18, (.05, 0, 1.68), (1, .95, 1.05), skin, 12)
    P['head'] = b
    for s, S in ((1, 'L'), (-1, 'R')):
        y = s * .27 * w
        b = MB()
        b.ball(.095 * w, (0, y, 1.4), col=coat, n=10)
        b.tube((0, y, 1.4), (0, y + s * .02, 1.12), .08 * w, .07 * w, coat, 10)
        P['arm' + S] = b
        b = MB()
        b.tube((0, y + s * .02, 1.13), (0, y + s * .02, .9), .07 * w, .06 * w, coat, 10)
        b.lathe([(.06, .88), (.078, .89), (.078, .95), (.06, .96)], Matrix.Translation((0, y + s * .02, 0)), coat2, 10)
        b.ball(.068 * w, (.01, y + s * .02, .83), (1, .8, 1.15), skin, 9)
        if s < 0 and tool:
            yy = y + s * .02
            hand, b = b, MB()
            if tool == 'wrench':
                b.box((.62, .045, .07), (.3, yy, .83), col=STEEL)
                for q in (-.07, .07):
                    b.box((.16, .05, .05), (.67, yy, .83 + q), (0, -q * 4, 0), STEEL)
                b.box((.16, .055, .08), (.03, yy, .83), col=rgb('#b23a2a'))
            elif tool == 'club':
                b.tube((-.1, yy, .83), (.62, yy, .83), .03, .07, WOOD, 8)
                for i in range(5):
                    b.cone(.02, .003, .08, (.42 + i * .04, yy, .83 + (.1 if i % 2 else -.1)), (0 if i % 2 else math.pi, 0, 0), STEEL, 5)
            elif tool == 'torch':
                b.tube((-.05, yy, .83), (.45, yy, .83), .03, col=WOOD2, n=7)
                b.ball(.075, (.48, yy, .83), col=BLACK, n=8)
            elif tool == 'hammer':
                b.tube((-.1, yy, .83), (.75, yy, .83), .035, col=WOOD, n=7)
                b.box((.22, .2, .42), (.8, yy, .83), col=IRON)
            held, b = b, hand
        P['fore' + S] = b
        if s < 0 and tool:
            P['tool'] = held
        if s < 0 and spade:                       # to shovel coal, with and without coal on it
            yy = y + s * .02
            b = MB()
            b.tube((-.42, yy, .83), (.5, yy, .83), .032, col=WOOD, n=7), b.box((.07, .2, .07), (-.44, yy, .83), col=WOOD2)
            b.box((.34, .26, .04), (.66, yy, .81), col=STEEL), b.box((.34, .03, .1), (.66, yy + .13, .85), col=IRON), b.box((.34, .03, .1), (.66, yy - .13, .85), col=IRON), b.box((.03, .26, .1), (.5, yy, .85), col=IRON)
            P['spade'] = b
            b = MB()
            for q in range(5):
                b.box((.15, .13, .13), (.58 + (q % 3) * .08, yy - .06 + (q % 2) * .12, .9 + (q // 3) * .09), (q, q * 2, q), mix(BLACK, IRON, q * .12))
            P['lump'] = b
        if s < 0 and xbow:  # along the forearm: it points forwards when the arm is up
            yy = y + s * .02
            b = MB()
            b.box((.09, .07, .66), (.02, yy, .68), col=WOOD2)
            b.box((.05, .06, .14), (-.06, yy, .84), (0, .3, 0), WOOD)
            b.path([(-.36, yy, .56), (-.22, yy, .45), (.02, yy, .41), (.26, yy, .45), (.4, yy, .56)], .032, STEEL, 6)
            b.path([(-.36, yy, .56), (.02, yy, .72), (.4, yy, .56)], .012, WHITE, 4)
            b.tube((.075, yy, .8), (.075, yy, .32), .02, col=WHITE, n=5), b.cone(.05, .004, .12, (.075, yy, .28), (math.pi, 0, 0), STEEL, 5)
            P['xbow'] = b
        y = s * .115 * w
        b = MB()
        b.tube((0, y, .92), (0, y, .48), .115 * w, .09 * w, trousers, 10)
        P['leg' + S] = b
        b = MB()
        b.ball(.088 * w, (0, y, .48), col=trousers, n=9)
        b.tube((0, y, .48), (0, y, .16), .088 * w, .075 * w, boots, 10)
        b.ball(.095 * w, (.045, y, .075), (1.6, .9, .8), boots, 10)
        b.box((.27 * w, .15 * w, .035), (.045, y, .018), col=BLACK)
        P['shin' + S] = b
    at = {'body': (0, 0, .92), 'head': (0, 0, 1.52)}
    for s, S in ((1, 'L'), (-1, 'R')):
        at['arm' + S] = (0, s * .27 * w, 1.4)
        at['fore' + S] = (0, s * .27 * w, 1.12)
        at['leg' + S] = (0, s * .115 * w, .92)
        at['shin' + S] = (0, s * .115 * w, .48)
    at['tool'] = at['xbow'] = at['spade'] = at['lump'] = (.01, -.29 * w, .83)
    par = {'head': 'body', 'armL': 'body', 'armR': 'body', 'foreL': 'armL', 'foreR': 'armR', 'shinL': 'legL', 'shinR': 'legR', 'tool': 'foreR', 'xbow': 'foreR', 'spade': 'foreR', 'lump': 'spade'}
    limbs(name, {k: {'solid': v} for k, v in P.items()}, par, at, ao=.35)


man('hero', rgb('#2f5f8a'), rgb('#24496b'), rgb('#6b5337'), rgb('#3a2a20'), hat='cap', hatc=rgb('#27425e'), scarf=rgb('#d8402c'), tool='wrench', xbow=True, spade=True)
man('raider', rgb('#7a4a32'), rgb('#54321f'), rgb('#4a4a42'), rgb('#2a221c'), hat='brim', hatc=rgb('#4a3020'), scarf=rgb('#b8342a'), mask=rgb('#b8342a'), tool='club')
man('torcher', rgb('#8a7a34'), rgb('#5e5222'), rgb('#3a3630'), rgb('#2a221c'), hat='hood', hatc=rgb('#6a5d28'), mask=rgb('#2a2a2a'), tool='torch')
man('bruiser', rgb('#54605a'), rgb('#38423e'), rgb('#4e3a2a'), rgb('#241d18'), hat='helmet', beard=rgb('#a8562a'), tool='hammer', big=1.45)
man('chief', rgb('#8a2430'), rgb('#54121c'), rgb('#2c2c34'), rgb('#1c1a1a'), hat='brim', hatc=rgb('#1e1c22'), scarf=rgb('#e0b040'), beard=rgb('#2a2220'), tool='hammer', big=1.3)
ROT, ROT2 = rgb('#a3c864'), rgb('#86b088')
man('zombie', rgb('#8794ae'), rgb('#5a6988'), rgb('#4a4038'), rgb('#2a221c'), skin=ROT, hair=rgb('#2e2a28'), dead=rgb('#6d8a50'))
man('zombiew', rgb('#8a4a5a'), rgb('#6a3444'), rgb('#54484c'), ROT2, skin=ROT2, hair=rgb('#7a6a5a'), dead=rgb('#54705e'), big=.9)
man('hulk', rgb('#6a5a3a'), rgb('#4a3e28'), rgb('#3a3a46'), rgb('#241d18'), skin=rgb('#7a9a5a'), hat='none', dead=rgb('#5c7a42'), big=1.5)
man('keeper', rgb('#355a48'), rgb('#24402f'), rgb('#4a4238'), rgb('#2a221c'), hat='cap', hatc=rgb('#2c4a3a'), beard=rgb('#dcd8cc'), hair=rgb('#dcd8cc'))
man('woman', rgb('#c98a3a'), rgb('#96622a'), rgb('#5a4436'), rgb('#33261e'), scarf=rgb('#3a7a78'), apron=rgb('#e8dcc0'), hair=rgb('#7a2e1a'))


def horse():
    H, M, HOOF = rgb('#8a5634'), rgb('#2c1c14'), rgb('#1c1816')
    P = {}
    b = MB()
    secs = [(-.95, 1.42, .1, .1), (-.85, 1.4, .3, .24), (-.45, 1.38, .34, .29), (0, 1.32, .35, .3), (.45, 1.36, .37, .28), (.75, 1.46, .3, .2), (.92, 1.5, .12, .1)]

    def fn(u, v):
        x, z, h, w = spline(secs, u)
        a = v * 2 * math.pi
        return V((x, max(w, .01) * math.sin(a), z - max(h, .01) * math.cos(a)))
    b.sheet(fn, 14, 12, H)
    b.path([(.6, 0, 1.55), (.95, 0, 1.95), (1.1, 0, 2.2)], lambda t: .24 - .11 * t, H, 10)
    b.path([(.42, 0, 1.78), (.75, 0, 2.1), (.98, 0, 2.36)], .06, M, 6, 2.2)
    b.box((.55, .62, .08), (-.02, 0, 1.68), col=rgb('#5e2a20'))
    b.box((.5, .3, .1), (-.02, 0, 1.75), col=WOOD2)
    P['body'] = b
    b = MB()
    b.path([(1.02, 0, 2.28), (1.25, 0, 2.18), (1.5, 0, 1.96), (1.56, 0, 1.9)], lambda t: .15 - .05 * t, H, 10)
    for s in (-1, 1):
        b.cone(.05, .005, .17, (1.03, s * .08, 2.45), col=H, n=6)
        b.ball(.025, (1.22, s * .125, 2.23), col=HOOF, n=6)
    b.box((.05, .24, .05), (1.4, 0, 2.03), (0, .7, 0), rgb('#5e2a20'))
    P['head'] = b
    b = MB()
    b.path([(-.9, 0, 1.55), (-1.12, 0, 1.4), (-1.2, 0, 1.0), (-1.22, 0, .8)], lambda t: .04 + .07 * math.sin(t * 2.6), M, 7)
    P['tail'] = b
    at = {'body': (0, 0, 1.4), 'head': (1.02, 0, 2.28), 'tail': (-.9, 0, 1.55)}
    par = {'head': 'body', 'tail': 'body'}
    for x, N in ((.55, 'F'), (-.62, 'B')):
        for s, S in ((1, 'L'), (-1, 'R')):
            y = s * .17
            b = MB()
            b.tube((x, y, 1.3), (x, y, .68), .13, .07, H, 9)
            P['leg' + N + S] = b
            b = MB()
            b.ball(.075, (x, y, .68), col=H, n=8)
            b.tube((x, y, .68), (x, y, .14), .06, .045, H, 8)
            b.cone(.085, .06, .14, (x, y, .07), col=HOOF, n=9)
            P['shin' + N + S] = b
            at['leg' + N + S], at['shin' + N + S] = (x, y, 1.25), (x, y, .68)
            par['shin' + N + S] = 'leg' + N + S
    limbs('horse', {k: {'solid': v} for k, v in P.items()}, par, at, ao=.4)


horse()

# ---------- vehicles
X90 = Matrix.Rotation(math.pi / 2, 4, 'Y')


def smallwheel(b, x, y, r=.36):
    M = Matrix.Translation((x, y, r)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    b.lathe([(r * .7, -.06), (r, -.06), (r, .04), (r * 1.1, .05), (r * 1.1, .07), (r * .7, .07), (r * .7, -.06)], M, IRON, 18, False)
    b.cone(r * .75, r * .75, .06, (x, y, r), (math.pi / 2, 0, 0), rgb('#7a3326'), 14)


b = MB()                                        # raiders' handcar, 3.4 m
for i in range(9):
    b.box((.36, 1.9, .1), (-1.52 + i * .38, 0, .72), col=WOOD if i % 2 else WOOD2)
b.box((3.4, .14, .2), (0, -.7, .58), col=WOOD2), b.box((3.4, .14, .2), (0, .7, .58), col=WOOD2)
for x in (-1.1, 1.1):
    for y in (-.74, .74):
        smallwheel(b, x, y)
for y in (-.2, .2):
    b.tube((-.3, y, .77), (0, y, 1.5), .05, col=IRON), b.tube((.3, y, .77), (0, y, 1.5), .05, col=IRON)
b.tube((1.6, .7, .7), (1.6, .7, 2.6), .04, col=WOOD2)
b.quad([(1.58, .7, 2.55), (.5, .7, 2.4), (.6, .7, 2.0), (1.58, .7, 1.9)], rgb('#a82c24'))
b.quad([(1.58, .69, 1.9), (.6, .69, 2.0), (.5, .69, 2.4), (1.58, .69, 2.55)], rgb('#a82c24'))
add('handcar', ao=.7, ground=0, solid=b)
b = MB()
b.tube((-1.0, 0, 0), (1.0, 0, 0), .05, col=IRON), b.tube((-1, -.35, 0), (-1, .35, 0), .04, col=WOOD), b.tube((1, -.35, 0), (1, .35, 0), .04, col=WOOD)
add('pump', ao=0, solid=b)

b, g = MB(), MB()                               # the chief's steam handcar, 6.5 m
for i in range(17):
    b.box((.37, 2.1, .12), (-3.04 + i * .38, 0, .85), col=WOOD if i % 2 else WOOD2)
b.box((6.5, .2, .3), (0, -.75, .66), col=IRON), b.box((6.5, .2, .3), (0, .75, .66), col=IRON)
for x in (-2.4, -.8, .8, 2.4):
    for y in (-.78, .78):
        smallwheel(b, x, y, .42)
b.lathe([(.02, .9), (.62, .9), (.66, 1.0), (.66, 2.2), (.5, 2.5), (.2, 2.6), (.2, 3.1), (.3, 3.2)], Matrix.Translation((-2.2, 0, 0)), IRON, 18)
for z in (1.1, 1.6, 2.1):
    b.lathe([(.65, z), (.7, z + .02), (.7, z + .08), (.65, z + .1)], Matrix.Translation((-2.2, 0, 0)), BRASS, 18)
g.box((.4, .05, .3), (-2.2, -.66, 1.35), col=rgb('#ff7a22'))
for i in range(6):                              # armour plates with spikes
    b.box((.85, .1, .9), (-.9 + i * .82, -1.05, 1.25), (0, 0, 0), STEEL if i % 2 else rgb('#8a2c22', .3))
    b.cone(.08, .005, .4, (-.9 + i * .82, -1.28, 1.35), (math.pi / 2, 0, 0), STEEL, 7)
b.lathe([(.02, 0), (.3, .02), (.34, .3), (.34, 1.3), (.27, 1.32), (.25, .4)], Matrix.Translation((1.6, 0, 1.3)) @ Matrix.Rotation(-.6, 4, 'Y') @ Matrix.Translation((0, 0, -.2)), IRON, 16)      # mortar
b.box((.9, .9, .5), (1.6, 0, 1.15), col=WOOD2)
b.tube((3.0, .8, .9), (3.0, .8, 4.2), .06, col=WOOD2)
for s in (0, .02):
    b.sheet(lambda u, v, s=s: V((2.98 - 1.7 * u, .8 + s + .1 * math.sin(u * 5), 4.1 - 1.0 * v - .15 * u)), 6, 3, rgb('#1c1a1e'))
b.ball(.2, (2.1, .72, 3.6), (1, .3, 1), WHITE, 10)
add('bosscar', ao=.8, ground=0, solid=b, glow=g)


def armoured(name, gun):
    b, g = MB(), MB()
    GR, GR2, RU = rgb('#5b4a3c', .35), rgb('#463a31', .4), rgb('#a24a26', .2)
    b.box((11, 2.9, .5), (0, 0, .95), col=IRON)
    for x in (-4.2, -3, 3, 4.2):
        smallwheel(b, x, -.8, .46), smallwheel(b, x, .8, .46)
    for i in range(8):
        for z, h in ((1.9, 1.35), (3.3, 1.35), (4.55, 1.0)):
            b.box((1.36, 2.9 - (z > 4) * .5, h), (-4.8 + i * 1.37, 0, z), (0, 0, rnd.uniform(-.012, .012)), rnd.choice((GR, GR2, GR, RU)))
    for i in range(24):
        for z in (1.35, 2.55, 3.95):
            b.ball(.05, (-5.4 + i * .47, -1.47, z), col=STEEL, n=5)
    for x in (-3.6, -1.2, 1.2, 3.6):
        b.box((.9, .12, .2), (x, -1.47, 3.3), col=BLACK)
        g.box((.8, .13, .1), (x, -1.47, 3.3), col=rgb('#ff6a22'))
    for x in (-5.4, 5.4):
        b.cone(.3, .01, 1.0, (x * 1.05, 0, 1.2), (0, math.pi / 2 * (1 if x > 0 else -1), 0), STEEL, 8)
    if gun:
        b.cone(1.25, 1.05, 1.1, (0, 0, 5.5), col=GR2, n=12)
        b.cone(1.05, .5, .4, (0, 0, 6.2), col=RU, n=12)
        g.box((.05, .5, .16), (1.13, 0, 5.7), col=rgb('#ff6a22'))
    else:
        b.lathe([(.5, 5), (.4, 5.3), (.4, 6.6), (.6, 6.9), (.45, 6.95)], Matrix.Translation((3.4, 0, 0)), IRON, 14)
        b.box((3, 2, 1.0), (-3.2, 0, 5.4), col=GR2)
        for s in (-1, 1):
            b.cone(.35, .02, 1.3, (5.6, s * .8, 2.6), (0, math.pi / 2, s * .2), WHITE, 8)
    add(name, ao=1.2, ground=0, solid=b, glow=g)


rnd = random.Random(5)
armoured('ironhead', False), armoured('ironcar', True)
b = MB()
M = Matrix.Rotation(math.pi / 2, 4, 'Y')
b.lathe([(.01, -.5), (.35, -.45), (.33, .4), (.22, 2.2), (.3, 2.25), (.3, 2.5), (.19, 2.5), (.17, 2)], M, IRON, 14)
add('irongun', ao=.4, solid=b)

b, g = MB(), MB()
b.ball(.3, (0, 0, 0), col=rgb('#2a2c33', .5), n=16)
b.cone(.09, .08, .12, (0, 0, .31), col=BRASS, n=10)
b.path([(0, 0, .34), (.05, 0, .44), (.14, 0, .5)], .02, WOOD, 5)
b.box((.02, .02, .02), (0, 0, 0), col=IRON)
g.ball(.06, (.15, 0, .51), col=rgb('#ffb030'), n=6)
add('bomb', ao=0, ground=None, solid=b, glow=g)
b = MB()
for i in range(3):
    b.tube((-.25, (i - 1) * .1, (.08 if i == 1 else 0)), (.25, (i - 1) * .1, (.08 if i == 1 else 0)), .06, col=rgb('#c83424'), n=9)
b.box((.08, .34, .2), (0, 0, .04), col=WOOD2)
g = MB()
g.ball(.05, (.36, 0, .14), col=rgb('#ffb030'), n=6)
add('dynamite', ao=0, ground=None, solid=b, glow=g)
b = MB()
b.tube((-.35, 0, 0), (.25, 0, 0), .018, col=WOOD, n=5), b.cone(.045, .002, .14, (.3, 0, 0), (0, math.pi / 2, 0), STEEL, 5)
for a in (0, 1.57):
    b.box((.14, .1, .008), (-.3, 0, 0), (a, 0, 0), WHITE)
add('bolt', ao=0, ground=None, solid=b)
b = MB()
b.ball(.16, (0, 0, 0), col=BLACK, n=12)
add('ball', ao=0, ground=None, solid=b)
# ---------- the crew: people that you take aboard
man('mia', rgb('#d9742e'), rgb('#7a3c1e'), rgb('#3f5a78'), rgb('#33261e'), hat='cap', hatc=rgb('#3f5a78'), tool='wrench', hair=rgb('#a8442a'), big=.92)
man('finn', rgb('#3f7a4a'), rgb('#2c5434'), rgb('#6b5338'), rgb('#33261e'), hat='brim', hatc=rgb('#5a4630'), scarf=rgb('#e0b040'), hair=rgb('#d8b45a'), xbow=True)
man('otto', rgb('#b8bcc4'), rgb('#3a3e46'), rgb('#3a3e46'), rgb('#24262a'), hat='cap', hatc=BLACK, beard=rgb('#c9ccd2'), scarf=rgb('#b23a2a'), big=1.16, spade=True)
man('rosa', rgb('#a8376a'), rgb('#7a2850'), rgb('#4a3a5a'), rgb('#33261e'), hat='brim', hatc=WHITE, apron=WHITE, hair=rgb('#2c1c14'), skin=rgb('#a8714c'))
# ---------- the White North
man('trapper', rgb('#6f7f92'), rgb('#e6dcc8'), rgb('#4a4650'), rgb('#2c2622'), hat='hood', hatc=rgb('#e6dcc8'), mask=rgb('#8a2f3a'), tool='club', big=1.15)
man('brother', rgb('#8a4a32'), rgb('#e6dcc8'), rgb('#3e4654'), rgb('#33261e'), hat='hood', hatc=rgb('#e6dcc8'), scarf=rgb('#3a7a78'), beard=rgb('#7a2e1a'))


def wolf():
    F, F2, D = rgb('#7f8ea6'), rgb('#dfe8f2'), rgb('#3a4358')
    P = {}
    b = MB()
    secs = [(-.62, .8, .06, .05), (-.52, .8, .19, .15), (-.2, .78, .21, .16), (.15, .8, .27, .19), (.42, .86, .27, .19), (.62, .95, .14, .11)]

    def fn(u, v):
        x, z, h, w = spline(secs, u)
        a = v * 2 * math.pi
        return V((x, max(w, .01) * math.sin(a), z - max(h, .01) * math.cos(a)))
    b.sheet(fn, 12, 12, lambda u, v, p: mix(F2, F, (p.z - .62) * 5) if p.z < .85 else mix(F, D, (p.z - .88) * 5))
    for k in range(6):
        b.cone(.08, .005, .24, (.42 - k * .1, 0, 1.1 - k * .02), (0, -.7, 0), D, 5)
    P['body'] = b
    b = MB()
    b.path([(.5, 0, .95), (.72, 0, 1.1), (.8, 0, 1.12)], lambda t: .19 - .04 * t, F, 10)
    b.ball(.17, (.82, 0, 1.13), (1.05, .95, .95), F, 12), b.path([(.88, 0, 1.1), (1.05, 0, 1.05), (1.16, 0, 1.04)], lambda t: .1 - .035 * t, F2, 8)
    b.ball(.035, (1.2, 0, 1.06), col=rgb('#14161c'), n=6), b.box((.2, .1, .025), (1.05, 0, .97), (0, .18, 0), rgb('#5a1c22'))
    for s in (-1, 1):
        b.cone(.065, .005, .2, (.76, s * .1, 1.33), (s * -.15, -.1, 0), D, 5), b.ball(.03, (.95, s * .105, 1.17), col=rgb('#ffe060'), n=6)
        for q in range(2):
            b.cone(.014, .002, .06, (1.1 - q * .07, s * .035, .99), (math.pi, 0, 0), F2, 4)
    P['head'] = b
    b = MB()
    b.path([(-.56, 0, .85), (-.8, 0, .82), (-1.02, 0, .68), (-1.16, 0, .6)], lambda t: .05 + .09 * math.sin(t * 2.7), lambda t, p: mix(F, F2, t * t), 8)
    P['tail'] = b
    at = {'body': (0, 0, .82), 'head': (.52, 0, .98), 'tail': (-.56, 0, .85)}
    par = {'head': 'body', 'tail': 'body'}
    for x, N in ((.4, 'F'), (-.42, 'B')):
        for s, S in ((1, 'L'), (-1, 'R')):
            y = s * .12
            b = MB()
            b.tube((x, y, .75), (x, y, .38), .1, .055, F, 8)
            P['leg' + N + S] = b
            b = MB()
            b.tube((x, y, .4), (x, y, .06), .05, .035, F2, 7), b.ball(.055, (x + .03, y, .04), (1.4, 1, .75), F2, 7)
            P['shin' + N + S] = b
            at['leg' + N + S], at['shin' + N + S] = (x, y, .72), (x, y, .38)
            par['shin' + N + S] = 'leg' + N + S
    limbs('wolf', {k: {'solid': v} for k, v in P.items()}, par, at, ao=.25)


wolf()
b, g = MB(), MB()                               # snow sled with a motor and a track, 2.9 m
RED2, DARK = rgb('#a8323a', .25), rgb('#23262e', .3)
b.lathe([(.02, 0), (.3, .06), (.36, .4), (.34, .9), (.2, 1.2), (.03, 1.3)], Matrix.Translation((.15, 0, .62)) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Diagonal((1, 1.15, 1, 1)), RED2, 12)
b.box((1.5, .42, .2), (-.65, 0, .86), col=DARK), b.box((1.9, .5, .34), (-.5, 0, .4), col=IRON)
for k in range(13):
    b.box((.08, .54, .07), (-1.4 + k * .15, 0, .2), col=DARK)
for x in (-1.4, .4):
    b.cone(.22, .22, .52, (x, 0, .4), (math.pi / 2, 0, 0), DARK, 12)
for s in (-1, 1):
    b.path([(.2, s * .5, .1), (1.2, s * .5, .08), (1.6, s * .5, .22), (1.75, s * .5, .48)], .05, STEEL, 6, 1.6)
    b.tube((1.0, s * .5, .12), (.8, s * .2, .6), .04, col=IRON, n=6), b.tube((.35, 0, 1.05), (.2, s * .42, 1.28), .03, col=IRON, n=6), g.ball(.07, (1.42, s * .13, .72), col=rgb('#ffe9a0'), n=7)
b.quad([(.75, -.26, .95), (.75, .26, .95), (.45, .22, 1.35), (.45, -.22, 1.35)], rgb('#9fc8e0', .4)), b.quad([(.45, -.22, 1.35), (.45, .22, 1.35), (.75, .26, .95), (.75, -.26, .95)], rgb('#9fc8e0', .4))
b.tube((-1.3, .2, .6), (-1.7, .2, .75), .06, col=IRON, n=7), b.box((.4, .5, .3), (-1.3, 0, 1.05), col=WOOD2)
add('sled', ao=.5, ground=0, solid=b, glow=g)

b, g = MB(), MB()                               # the Snowbreaker: a rotary snow plough, 17 m
BL, BL2, HULL = rgb('#3f5a78', .35), rgb('#2c4058', .4), rgb('#6a7f98', .3)
b.box((16.5, 2.8, .5), (-.6, 0, .95), col=IRON)
for x in (-7.6, -6.3, -2.6, -1.3, 2.4, 3.7, 5.0):
    smallwheel(b, x, -.8, .48), smallwheel(b, x, .8, .48)
for i in range(8):
    for z, h in ((1.85, 1.3), (3.2, 1.35)):
        b.box((1.24, 2.8, h), (1.6 + i * .0 - 9.6 + i * 1.26, 0, z), (0, 0, rnd.uniform(-.01, .01)), rnd.choice((BL, BL2, BL, HULL)))
b.box((10.4, 3.1, .22), (-3.6, 0, 4.0), col=BL2), b.box((4.2, 2.6, 1.5), (-6.2, 0, 4.8), col=BL), b.box((4.6, 3.0, .2), (-6.2, 0, 5.62), col=BL2)
for x in (-7.4, -6.2, -5.0):
    g.box((.75, .1, .6), (x, -1.32, 4.9), col=rgb('#ffb347')), b.box((.9, .06, .08), (x, -1.38, 4.9), col=IRON)
b.lathe([(.95, 0), (1.02, .1), (1.02, 5.6), (.9, 5.7)], Matrix.Translation((-3.8, 0, 5.0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), HULL, 18)
for x in (-3, -1.4, .2, 1.4):
    b.lathe([(1.0, 0), (1.08, .02), (1.08, .16), (1.0, .18)], Matrix.Translation((x, 0, 5.0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), BRASS, 18)
b.lathe([(.42, 5.6), (.36, 5.9), (.36, 7.2), (.55, 7.45), (.42, 7.5)], Matrix.Translation((-2.4, 0, 0)), IRON, 14)
for i in range(30):
    for z in (1.3, 2.5, 3.8):
        b.ball(.05, (-8.6 + i * .34, -1.43, z), col=STEEL, n=5)
b.box((3.0, 3.4, 3.0), (3.4, 0, 2.6), col=BL2), b.box((2.6, 3.5, .5), (3.4, 0, 2.4), col=rgb('#c8a02c', .2))
for k in range(5):
    b.box((.3, 3.54, .52), (2.4 + k * .5, 0, 2.4), (0, .6, 0), DARK)
b.lathe([(1.5, 0), (2.3, 1.7), (2.42, 2.0), (2.3, 2.05), (2.1, 1.8), (1.2, .4)], Matrix.Translation((4.7, 0, 2.7)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), HULL, 22, False)
b.box((1.4, 3.2, .3), (5.7, 0, .35), (0, .35, 0), STEEL)
for s in (-1, 1):
    b.cone(.28, .01, 1.3, (5.6, s * 1.3, 4.5), (0, 1.1, 0), WHITE, 8), g.ball(.24, (4.9, s * 1.25, 5.05), col=rgb('#fff0b0'), n=9)
add('snowbreaker', ao=1.2, ground=0, solid=b, glow=g)
b = MB()                                        # its wheel of blades, turns around x
b.lathe([(.02, -.3), (.5, -.3), (.55, .3), (.2, .7), (.01, .75)], Matrix.Rotation(math.pi / 2, 4, 'Y'), rgb('#c8a02c', .3), 14)
for k in range(9):
    b.box((.14, .62, 1.85), (0, 0, 1.15), (0, 0, .6), STEEL if k % 2 else rgb('#a8323a', .3), Matrix.Rotation(k * math.pi * 2 / 9, 4, 'X'))
add('blades', ao=.4, ground=None, solid=b)
b = MB()                                        # the pipe that throws the snow, points to +x, turns around z
b.cone(.75, .6, .5, (0, 0, .2), col=IRON, n=14), b.path([(0, 0, .3), (0, 0, 1.0), (.4, 0, 1.5), (1.3, 0, 1.65)], lambda t: .5 - .12 * t, HULL, 12), b.lathe([(.4, 0), (.56, .05), (.56, .25), (.4, .3)], Matrix.Translation((1.15, 0, 1.63)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), BRASS, 14)
add('snowpipe', ao=.4, solid=b)
b = MB()                                        # what it throws
b.ico(.5, (0, 0, 0), 2, grain('#b8d4ee', '#ffffff', 3), False, lambda p: p * (1 + .3 * noise.noise(p * 5)))
add('snowball', ao=0, ground=None, solid=b)
# ---------- surprises and missions
man('trader', rgb('#7a3f86'), rgb('#4e2858'), rgb('#5a4630'), rgb('#33261e'), hat='brim', hatc=rgb('#d9a13c'), scarf=rgb('#3e8948'), beard=rgb('#3a2a20'), big=1.12)
man('doctor', rgb('#eef0ea'), rgb('#c9d2d2'), rgb('#3a4466'), rgb('#24262a'), hat='brim', hatc=rgb('#24262a'), scarf=rgb('#0099db'), hair=rgb('#8b9bb4'))
man('stranger', rgb('#6b6a4a'), rgb('#4a4a34'), rgb('#4e3a2a'), rgb('#2a221c'), hat='hood', hatc=rgb('#5a5940'), scarf=rgb('#b8342a'), hair=rgb('#4a2c1a'))


def floor(b, L, planks=9):
    for i in range(planks):
        b.box((L / planks - .02, 1.9, .1), (-L / 2 + (i + .5) * L / planks, 0, .72), col=WOOD if i % 2 else WOOD2)
    for y in (-.7, .7):
        b.box((L, .14, .2), (0, y, .58), col=WOOD2)
    for x in (-L / 2 + .6, L / 2 - .6):
        for y in (-.74, .74):
            smallwheel(b, x, y)


b, g = MB(), MB()                               # the trader's cart: a counter, sacks, pots and a small striped roof at the back
floor(b, 4.4, 11)
b.box((1.7, .5, .75), (.9, -.6, 1.14), col=rgb('#b86f50')), b.box((1.9, .7, .08), (.9, -.6, 1.55), col=rgb('#e4a672'))
for x, c in ((-1.75, '#c39a68'), (-1.2, '#a5744a')):
    b.box((.6, .7, .55), (x, .35, 1.05), col=rgb(c)), b.box((.64, .74, .06), (x, .35, 1.2), col=WOOD2)
b.box((.5, .6, .45), (-1.5, .35, 1.55), col=rgb('#4f7a6a'))
for k, c in enumerate(('#e43b44', '#0099db', '#feae34')):
    b.lathe([(.02, 0), (.11, .02), (.13, .14), (.06, .24), (.08, .3)], Matrix.Translation((.4 + k * .4, -.62, 1.59)), rgb(c), 8)
for x in (-.1, 1.95):
    b.tube((x, .8, .75), (x, .8, 2.7), .05, col=WOOD2, n=6)
for k in range(6):
    b.box((.37, 1.1, .07), (-.0 + k * .37, .45, 2.72), (.22, 0, 0), rgb('#e43b44') if k % 2 else WHITE)
b.tube((1.95, .3, 2.6), (1.95, .1, 2.3), .02, col=IRON, n=5), g.ball(.13, (1.95, .1, 2.2), col=rgb('#ffdf9a'), n=8)
add('tradecar', ao=.7, ground=0, solid=b, glow=g)

b, g = MB(), MB()                               # a small steam car with a dead fire
floor(b, 4.0, 10)
b.lathe([(.02, 0), (.42, .02), (.46, .1), (.46, 1.0), (.3, 1.2), (.14, 1.25), (.14, 1.8), (.2, 1.86)], Matrix.Translation((1.2, .1, .77)), rgb('#3e6a5a', .4), 14)
for z in (.95, 1.35, 1.65):
    b.lathe([(.45, z), (.49, z + .01), (.49, z + .07), (.45, z + .08)], Matrix.Translation((1.2, .1, 0)), BRASS, 14)
b.box((.34, .06, .26), (1.2, -.36, 1.05), col=BLACK)
b.box((.5, 1.3, .1), (-.9, 0, 1.15), col=WOOD), b.box((.08, 1.3, .5), (-1.15, 0, 1.45), col=WOOD)
b.box((.5, .5, .4), (-1.65, .4, 1.0), col=rgb('#8a5a3a')), b.box((.4, .45, .3), (-1.65, .4, 1.35), col=rgb('#35688f'))
add('steamcar', ao=.7, ground=0, solid=b, glow=g)

b = MB()                                        # a runaway wagon. What lies on it is taken off piece by piece
floor(b, 6.4, 16)
for x in (-3.1, 3.1):
    b.box((.1, 1.9, .5), (x, 0, 1.0), col=WOOD2)
for x in (-1.6, 0, 1.6):
    b.box((.1, .08, .5), (x, .92, 1.0), col=WOOD2)
b.box((6.2, .06, .14), (0, .93, 1.15), col=WOOD)
add('flatcar', ao=.7, ground=0, solid=b)
b = MB()
b.box((1.1, 1.1, .9), (0, 0, .45), col=rgb('#c39a68'))
for z in (.08, .82):
    b.box((1.16, 1.16, .12), (0, 0, z), col=WOOD2)
for x in (-.5, .5):
    b.box((.12, 1.17, .9), (x, 0, .45), col=WOOD2)
b.box((.5, .03, .4), (0, -.56, .46), col=rgb('#feae34'))
add('load', ao=.3, ground=0, solid=b)

b, g = MB(), MB()                               # a crate of dynamite
b.box((1.1, .8, .55), (0, 0, .28), col=rgb('#a22633'))
for z in (.05, .52):
    b.box((1.16, .86, .08), (0, 0, z), col=WOOD2)
b.box((.55, .03, .3), (0, -.42, .29), col=rgb('#fee761')), b.box((.08, .04, .16), (0, -.43, .32), col=BLACK), b.box((.08, .04, .05), (0, -.43, .19), col=BLACK)
for i in range(5):
    b.tube((-.4 + i * .2, 0, .5), (-.4 + i * .2, 0, .82), .08, col=rgb('#e43b44'), n=8), b.tube((-.4 + i * .2, 0, .82), (-.36 + i * .2, 0, .94), .015, col=WHITE, n=4)
add('tnt', ao=.3, ground=0, solid=b)

g = MB()
g.ball(.22, (0, 0, 0), (1, 1, 1.15), rgb('#7ff4f0'), 10), g.cone(.13, .01, .4, (0, 0, .32), col=rgb('#7ff4f0'), n=8)
g.ball(.1, (0, -.17, .02), col=rgb('#ffffff'), n=7)
add('wisp', ao=0, ground=None, glow=g)
b, g = MB(), MB()                               # a piece of a star
b.ico(.34, (0, 0, .1), 1, grain('#5a6988', '#3a4466', 4), False, lambda p: p * (1 + .5 * noise.noise(p * 3)))
for k in range(5):
    a = k * 1.257
    g.cone(.12, .01, .34, (.26 * math.cos(a), -.12, .1 + .26 * math.sin(a)), (0, math.pi / 2 - a, 0), rgb('#fee761'), 5)
g.ball(.2, (0, -.18, .1), col=rgb('#fee761'), n=8)
add('star', ao=0, ground=None, solid=b, glow=g)

b, g = MB(), MB()                               # a balloon with a crate on a rope. z = 0 is the crate
B1, B2 = rgb('#e43b44'), rgb('#ead4aa')


def skin(u, v):
    a, q = u * 2 * math.pi, v
    r = 2.1 * math.sin(math.pi * min(1, q * .93 + .07)) ** .75
    return V((r * math.cos(a), r * math.sin(a), 5.2 + 4.0 * q))


b.sheet(skin, 16, 9, lambda u, v, p: B1 if int(u * 15.99 / 2) % 2 else B2)
b.box((.9, .9, .6), (0, 0, 3.6), col=rgb('#b86f50')), b.box((1.0, 1.0, .1), (0, 0, 3.92), col=WOOD2)
for x in (-.42, .42):
    for y in (-.42, .42):
        b.tube((x, y, 3.9), (x * 1.4, y * 1.4, 5.5), .025, col=WOOD2, n=4)
g.cone(.16, .02, .5, (0, 0, 4.7), col=rgb('#feae34'), n=7)
b.tube((0, 0, .6), (0, 0, 3.3), .03, col=WHITE, n=4)
add('balloon', ao=.4, ground=None, solid=b, glow=g)


def bird(name, F, F2, D, BEAK, eye, k=1.0):
    """A bird of about 1 m wing. Wings turn around x at the body."""
    P = {}
    b = MB()
    b.path([(-.5, 0, .32), (-.25, 0, .36), (.1, 0, .42), (.3, 0, .5)], lambda t: .06 + .15 * math.sin(t * 2.6 + .2), F, 9)
    b.box((.42, .26, .04), (-.62, 0, .3), (0, .2, 0), D), b.ball(.15, (.12, 0, .34), (1.1, .9, .9), F2, 9)
    for s in (-1, 1):
        b.tube((.02, s * .07, .24), (.04, s * .07, .02), .02, col=BEAK, n=5), b.box((.16, .07, .03), (.08, s * .07, .015), col=BEAK)
    P['body'] = b
    b = MB()
    b.ball(.13, (.36, 0, .62), col=F, n=9), b.cone(.065, .008, .28, (.57, 0, .6), (0, math.pi / 2 + .12, 0), BEAK, 6)
    for s in (-1, 1):
        b.ball(.03, (.43, s * .1, .66), col=eye, n=6)
    P['head'] = b
    for s, S in ((1, 'L'), (-1, 'R')):
        b = MB()
        for q in range(5):
            b.box((.5 - q * .06, .24, .045), (.02 - q * .05, s * (.18 + q * .2), .46 + q * .015), (0, 0, s * -.12 * q), F if q < 2 else D)
        P['wing' + S] = b
    at = {'body': (0, 0, .4), 'head': (.3, 0, .52), 'wingL': (0, .1, .46), 'wingR': (0, -.1, .46)}
    if k != 1:
        for b in P.values():
            for v in b.bm.verts:
                v.co *= k
        at = {n: tuple(q * k for q in p) for n, p in at.items()}
    limbs(name, {n: {'solid': v} for n, v in P.items()}, {'head': 'body', 'wingL': 'body', 'wingR': 'body'}, at, ao=.2)


bird('crow', rgb('#3a4466'), rgb('#262b44'), rgb('#181425'), rgb('#feae34'), rgb('#ffffff'))


# ---------- the Overgrown City
def ape(name, F, F2, D, k=1.0, moss=False):
    """It walks on its knuckles. The same joints as a man, so it moves like one."""
    P = {}
    b = MB()
    b.ball(.34, (.0, 0, .84), (1, 1.05, 1.05), F, 12), b.ball(.42, (.16, 0, 1.18), (.95, 1.12, .92), F, 14)
    b.ball(.3, (.32, 0, 1.12), (.75, 1.05, .9), F2, 10), b.ball(.3, (-.08, 0, 1.3), (1, 1.2, .8), D, 10)
    if moss:
        for q in range(6):
            b.ico(.17, (-.12 + .1 * (q % 3), -.34 + q * .13, 1.55 - .04 * (q % 2)), 1, mix(rgb('#3f7038'), rgb('#86b04c'), q / 5), False)
    P['body'] = b
    b = MB()
    b.ball(.22, (.42, 0, 1.56), (1, .95, 1.1), F, 12), b.cone(.15, .03, .2, (.36, 0, 1.82), col=D, n=7), b.ball(.15, (.57, 0, 1.47), (.9, 1, .75), F2, 10), b.box((.1, .3, .06), (.58, 0, 1.63), col=D)
    b.box((.04, .18, .025), (.7, 0, 1.43), col=rgb('#5a1c22'))
    for s in (-1, 1):
        b.ball(.032, (.61, s * .08, 1.585), col=rgb('#ffe060'), n=6), b.ball(.06, (.38, s * .22, 1.56), (1, .5, 1), F2, 7)
    P['head'] = b
    at = {'body': (0, 0, .74), 'head': (.34, 0, 1.42)}
    for s, S in ((1, 'L'), (-1, 'R')):
        y = s * .47
        b = MB()
        b.ball(.18, (.2, y, 1.3), col=F, n=10), b.tube((.2, y, 1.3), (.22, y + s * .05, .84), .16, .13, F, 9)
        P['arm' + S] = b
        b = MB()
        b.tube((.22, y + s * .05, .86), (.25, y + s * .04, .34), .13, .15, D, 9), b.ball(.13, (.27, y + s * .04, .24), (1.1, .9, .9), F2, 8)
        P['fore' + S] = b
        q = s * .2
        b = MB()
        b.tube((-.05, q, .76), (.04, q, .4), .17, .13, F, 9)
        P['leg' + S] = b
        b = MB()
        b.tube((.04, q, .42), (-.02, q, .1), .13, .09, D, 8), b.ball(.12, (.06, q, .07), (1.6, .9, .6), F2, 8)
        P['shin' + S] = b
        at['arm' + S], at['fore' + S], at['leg' + S], at['shin' + S] = (.2, y, 1.3), (.22, y + s * .05, .85), (-.05, q, .74), (.04, q, .41)
    if k != 1:
        for b in P.values():
            for v in b.bm.verts:
                v.co *= k
        at = {n: tuple(q * k for q in p) for n, p in at.items()}
    limbs(name, {n: {'solid': v} for n, v in P.items()}, {'head': 'body', 'armL': 'body', 'armR': 'body', 'foreL': 'armL', 'foreR': 'armR', 'shinL': 'legL', 'shinR': 'legR'}, at, ao=.3)


ape('ape', rgb('#6a4634'), rgb('#c49a78'), rgb('#4a2f26'))
ape('kong', rgb('#3a4466'), rgb('#8b8f9a'), rgb('#262b44'), 2.5, True)
bird('roc', rgb('#2f7a78'), rgb('#e8b05a'), rgb('#1c4a58'), rgb('#f0a03a'), rgb('#ffffff'), 2.1)
man('gardener', rgb('#4f8a4a'), rgb('#356434'), rgb('#7a6248'), rgb('#33261e'), hat='brim', hatc=rgb('#d8b45a'), scarf=rgb('#e88ab0'), apron=rgb('#c8a878'), hair=rgb('#dcd8cc'))
man('lightkeeper', rgb('#e8b43a'), rgb('#b8862a'), rgb('#3a4466'), rgb('#22242a'), hat='brim', hatc=rgb('#d89a2a'), beard=rgb('#e6e2d8'), scarf=rgb('#35688f'), hair=rgb('#e6e2d8'))
rl = random.Random(12)
for name, w, h in (('vinelow', 2.3, .95), ('vineroof', 2.3, .45)):     # they grow on the wagons, piece by piece
    b = MB()
    for q in range(3):
        b.path([(-w / 2, -.05, .08 + q * h * .25), (-.3, -.12, h * (.3 + q * .25)), (.4, -.1, h * (.15 + q * .3)), (w / 2, -.05, h * (.3 + q * .2))], lambda t: .055, rgb('#2f5a2c'), 6)
    for q in range(17):
        x, z = rl.uniform(-w / 2, w / 2), rl.uniform(.05, h)
        b.box((.34, .07, .24), (x, -.16 - rl.random() * .12, z), (rl.uniform(-.5, .5), rl.uniform(-.7, .7), rl.uniform(-.3, .3)), mix(rgb('#3f8a3a'), rgb('#9cd050'), rl.random()))
    for q in range(4):
        b.ball(.085, (-w * .38 + q * w * .25, -.3, h * rl.uniform(.35, .95)), col=rgb('#f07ab0'), n=6)
    add(name, ao=.2, ground=None, solid=b)
b = MB()                                        # what the giant ape throws
b.box((.62, .5, .46), (0, 0, .1), (.3, .2, .4), rgb('#a39c88')), b.box((.4, .44, .4), (.2, .1, .28), (.7, .5, .1), rgb('#8b8f8a')), b.box((.36, .3, .3), (-.24, -.05, -.02), (.2, .9, .5), rgb('#b8b09a'))
for q in range(3):
    b.tube((-.1 + q * .12, 0, .1), (-.35 + q * .33, .1, .72), .025, col=rgb('#9a5530'), n=4)
add('rubble', ao=.2, ground=None, solid=b)
done('people')
