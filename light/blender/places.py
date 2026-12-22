"""Things people left behind on the shore, and the shadows of the village."""
from lib import *

reset(8)
WOOD, DARKW = grain('#7d6248', '#4d3c2e', 1.6, (1, 1, 5)), grain('#46372a', '#2a201a', 2)
GREYW = grain('#8a8272', '#5b5448', 1.6, (1, 3, 3))
IRON, RUST = grain('#3b4144', '#6a452f', 2.5), grain('#7a4027', '#45322a', 1.6)
ROPE = rgb('#a8905e')

# ---- the wreck: a wooden cutter broken in two, 24 m long, bow towards +Y
def hull(b, y0, y1, bk, ny, seed):
    def pt(y, a):
        t = abs(y) / 12.5
        w = 3.3 * max(.02, 1 - t ** 2.4) ** .7
        d = 3.6 * (1 - .25 * t ** 3)
        s = -1 + 2 * a
        return V((w * math.copysign(abs(math.sin(s * math.pi / 2)) ** .75, s), y, .2 + d * (1 - max(0, math.cos(s * math.pi / 2)) ** .8) + .9 * t ** 2))
    na, vs = 22, []
    for i in range(ny + 1):
        vs.append([pt(y0 + (y1 - y0) * i / ny, j / na) for j in range(na + 1)])
    for i in range(ny):
        for j in range(na):
            e = (i / ny if bk > 0 else 1 - i / ny)
            if e > .55 and noise.noise(V((i * .8, j * .5, seed))) > .5 - (e - .55) * 1.7:
                continue
            if noise.noise(V((i * .45, j * .4, seed + 5))) > .46:
                continue
            q = [vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]]
            pl = .82 + .18 * ((j * 7 + i // 4) % 3) / 2
            c = [tuple(k * pl for k in mix(grain('#5a4636', '#33291f', .9)(p), rgb('#4c5a45'), max(0, .5 - p.z * .28)))[:3] + (0,) for p in q]
            b.quad(q, c, False)
    for i in range(0, ny + 1, 3):
        y = y0 + (y1 - y0) * i / ny
        b.path([pt(y, j / 14) * 1 + V((0, 0, 0)) for j in range(15)], .11, DARKW, 5, 1.3)


for nm, y0, y1, bk, ny in (('bow', 1, 12.4, -1, 24), ('stern', -12.2, -1, 1, 24)):
    b, w, c = MB(), MB(), MB()
    hull(b, y0, y1, bk, ny, 3 if bk > 0 else 9)
    w.path([(0, y0, .15), (0, y1 * .8 if bk < 0 else y0 * .8, .1), (0, y1, 1.2 if bk < 0 else .15)], .2, DARKW, 6)
    if bk < 0:
        w.path([(0, 11.5, 4.1), (0, 16, 5.6)], lambda t: .16 - .07 * t, WOOD, 8)
        for i in range(7):
            w.box((3.6 - .3 * i, .32, .09), (0, 6.2 + i * .55, 3.35), (.04 * (i % 2), .03 * (i % 3), 0), GREYW)
    else:
        w.path([(.2, -5, .3), (.5, -4.7, 5), (1.5, -4.2, 9.5)], lambda t: .24 - .1 * t, WOOD, 9)
        w.path([(-1.6, -4.4, 6.4), (3.2, -4.6, 7.4)], .09, WOOD, 6)
        c.sheet(lambda u, v: (-1.4 + 4.3 * u - .5 * v * u, -4.5 + .5 * math.sin(3 * u + 2 * v) * v, 6.4 + u - (2.9 - 1.3 * math.sin(u * 7) * .5) * v), 14, 9, lambda u, v, p: grain('#8f8a79', '#5e5b50', 1)(p)[:3] + (v * .8,))
        for i in range(8):
            w.box((4.6 - .1 * i, .34, .09), (0, -10.4 + i * .5, 3.3), (0, .03 * (i % 3 - 1), 0), GREYW)
        w.box((2.6, 2, 1.5), (0, -9.4, 4.1), col=DARKW)
        w.box((2.9, 2.3, .12), (0, -9.4, 4.9), (.05, 0, 0), WOOD)
    me = {'wood': b, 'paint': w}
    if bk > 0:
        me['cloth'] = c
    objs = [q.obj(f'wreck_{nm}_{k}', k, 0, .09 if k == 'wood' else 0) for k, q in me.items()]
    finish(objs, 2.2, .7, 0, 18)
    e = group('wreck_' + nm, objs)
    e.location = (-40 if bk > 0 else -60, 0, 0)

b, w, c, m = MB(), MB(), MB(), MB()                                  # rowing boat full of suitcases
def bp(u, v):
    y, s = -2 + 4 * u, -1 + 2 * v
    k = .85 * (1 - abs(2 * u - 1) ** 2.6 * .95)
    return V((k * math.copysign(abs(s) ** .8, s), y, .1 + .62 * abs(s) ** 2.2 + .25 * abs(2 * u - 1) ** 3))
b.sheet(bp, 20, 12, grain('#456a76', '#6b5b4a', 1.4))
for y in (-.9, .2, 1.1):
    w.box((1.4, .26, .05), (0, y, .52), col=GREYW)
for y in (-1.9, 1.9):
    w.box((.2, .14, .3), (0, y, .9), col=DARKW)
w.path([(.5, -1.6, .7), (.75, 1.6, .85)], .035, WOOD, 6)
for i, (x, y, z, r, cc) in enumerate(((0, -.4, .62, .1, '#6e3b2a'), (.1, -.35, .88, .5, '#37505a'), (-.15, .65, .62, -.2, '#8a713f'), (.2, 1.35, .7, .9, '#4b3a35'))):
    w.box((.72, .46, .24), (x, y, z), (0, 0, r), rgb(cc))
    for s in (-.22, .22):
        m.box((.05, .48, .26), V((x, y, z)) + Matrix.Rotation(r, 3, 'Z') @ V((s, 0, 0)), (0, 0, r), rgb('#b08d48'))
c.path([(-.35, -.75, .56), (-.42, -.72, .7), (-.38, -.7, .82)], lambda t: .1 - .03 * t, rgb('#b98f58'), 8)
c.ball(.085, (-.38, -.7, .92), col=rgb('#b98f58'), n=10)
for s in (-1, 1):
    c.ball(.035, (-.38 + s * .07, -.7, .99), col=rgb('#a57a48'), n=6)
b.bm.faces.ensure_lookup_table()
add('rowboat', .7, cloth2=b, paint=w, metal=m, cloth=c)

w, m = MB(), MB()                                                    # jetty, 5 m piece along Y
for i in range(13):
    if i in (4, 9):
        continue
    w.box((2.1 + .15 * math.sin(i * 5), .34, .08), (.05 * math.sin(i * 3), -2.4 + i * .4, 1.0), (0, .02 * math.sin(i * 9), .02 * math.sin(i * 4)), GREYW)
for x in (-.85, .85):
    w.box((.14, 5, .16), (x, 0, .88), col=DARKW)
    for y in (-2.2, 2.2):
        w.tube((x, y, -2.6), (x, y, 1.5 if x > 0 else 1.1), .13, .11, DARKW, 9)
m.path([(.85 + .15 * math.cos(a * .9), 2.2 + .15 * math.sin(a * .9), .95 + a * .02) for a in range(20)], .035, ROPE, 5)
add('jetty', .8, bevel=.01, wood=w, cloth=m)


def cabin(L, W, H, door, warm):
    """A small house, door towards -Y, hollow. Returns wood, paint, metal, glow."""
    w, p, m, g = MB(), MB(), MB(), MB()
    n = int(L / .34)
    for s in (-1, 1):
        for i in range(n):
            x = -L / 2 + (i + .5) * L / n
            if s < 0 and abs(x) < door / 2:
                w.box((L / n - .02, .09, H - 2.15), (x, s * W / 2, 2.15 + (H - 2.15) / 2), col=GREYW)
                continue
            hole = s > 0 and .7 < abs(x) < 1.45
            if hole:
                w.box((L / n - .02, .09, .95), (x, s * W / 2, .47), col=GREYW)
                w.box((L / n - .02, .09, H - 1.75), (x, s * W / 2, 1.75 + (H - 1.75) / 2), col=GREYW)
            else:
                w.box((L / n - .02, .09, H), (x, s * W / 2, H / 2), col=GREYW)
        k = int(W / .34)
        for i in range(k):
            y = -W / 2 + (i + .5) * W / k
            h = H + (1 - abs(y) / (W / 2)) * W * .42
            w.box((.09, W / k - .02, h), (s * L / 2, y, h / 2), col=GREYW)
        for i in range(9):                                           # roof
            t = (i + .5) / 9
            w.box((L + .7, W / 2 / 9 * 1.25, .06), (0, s * (W / 2 + .3) * (1 - t), H + .02 + t * W * .45), (-s * .7, 0, 0), grain('#4a443c', '#2f2c29', 1.5, (.6, 2, 2), i))
        for y in (-1, 1):
            p.box((.16, .16, H + .05), (s * L / 2, y * W / 2, H / 2), col=DARKW)
        p.box((.1, .16, 2.2), (s * door / 2, -W / 2, 1.1), col=DARKW)
    p.box((door + .2, .16, .12), (0, -W / 2, 2.2), col=DARKW)
    p.box((L, W, .08), (0, 0, .0), col=grain('#5d4a38', '#3a2e24', 1.5, (.5, 3, 1)))
    for s in (-1, 1):
        p.box((.9, .14, .08), (s * 1.08, W / 2, .95), col=DARKW)
        p.box((.05, .08, .8), (s * 1.08, W / 2, 1.35), col=DARKW)
    return w, p, m, g


w, p, m, g = cabin(5.6, 4.4, 2.5, 1.1, 1)                             # fisher hut with the dinner on the table
c = MB()
p.box((1.5, .9, .07), (.9, .5, .76), col=WOOD)
for x in (.25, 1.55):
    for y in (.15, .85):
        p.box((.08, .08, .74), (x, y, .37), col=DARKW)
for x, y in ((.55, .35), (1.3, .35), (.9, .75)):
    m.lathe([(.001, .8), (.12, .8), (.15, .83)], Matrix.Translation((x, y, 0)), rgb('#c4c2b4'), 14)
    c.ball(.07, (x + .02, y, .84), (1.1, .9, .5), rgb('#a8622f'), 8)
    c.ball(.045, (x - .05, y + .03, .84), (1, 1, .7), rgb('#6f7a3a'), 6)
m.lathe([(.001, .8), (.14, .82), (.17, .95), (.15, 1.0), (.001, 1.0)], Matrix.Translation((.95, .5, 0)), rgb('#30373a'), 14)
for x, y, r in ((.5, -.25, .2), (1.4, -.3, -.4), (.9, 1.25, 3)):
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(r, 4, 'Z')
    p.box((.42, .42, .05), (0, 0, .46), col=WOOD, M=M)
    p.box((.42, .05, .5), (0, -.2, .72), col=WOOD, M=M)
    for a in (-.17, .17):
        for d in (-.17, .17):
            p.box((.05, .05, .46), (a, d, .23), col=DARKW, M=M)
p.box((1.9, .85, .4), (-1.7, 1.5, .25), col=DARKW)
c.sheet(lambda u, v: (-2.6 + 1.8 * u, 1.1 + .82 * v, .5 + .1 * math.sin(math.pi * v) ** .5), 8, 6, rgb('#5a6b72'))
p.box((.36, .1, .7), (2.68, -.7, 1.7), (0, 0, -math.pi / 2), DARKW)
m.cone(.14, .14, .02, (2.6, -.7, 1.85), (0, math.pi / 2, 0), rgb('#d8cfb4'), 20)
for a, l in ((2 * math.pi / 6, .11), (2 * math.pi * 25 / 72, .075)):
    m.box((.012, .014, l), (2.585, -.7 - math.sin(a) * l / 2, 1.85 + math.cos(a) * l / 2), (a, 0, 0), rgb('#15120f'))
c.sheet(lambda u, v: (-2.68, -1.6 + 1.6 * u, 2.1 - .9 * v * (1 - .5 * math.sin(math.pi * u)) + .12 * math.sin(u * 8)), 12, 6, rgb('#74745f'))
add('hut', 1.1, bevel=0, rays=14, wood=w, paint=p, metal=m, cloth=c)
w, p, m, g = cabin(3.8, 3, 2.3, 1.1, 0)                               # shed
c = MB()
c.path([(.8 + .3 * math.cos(a * .5), .7 + .3 * math.sin(a * .5), .1 + a * .012) for a in range(50)], .04, ROPE, 5)
p.box((1.5, .4, .06), (-.7, 1.2, 1.2), col=WOOD)
add('shed', 1.1, rays=14, wood=w, paint=p, cloth=c)
w, m = MB(), MB()                                                    # door that sticks
for i in range(4):
    w.box((.26, .07, 2.05), (-.4 + i * .268, 0, 1.05), col=WOOD)
for z in (.4, 1.7):
    w.box((1.02, .05, .14), (0, -.05, z), col=DARKW)
m.box((.05, .1, .16), (.4, -.07, 1.05), col=IRON)
add('door', .4, bevel=.006, wood=w, metal=m)

w, c = MB(), MB()                                                    # seat on the hill, post with a drawing
for y in (-.16, .06):
    w.box((1.8, .19, .06), (0, y, .46), col=GREYW)
w.box((1.8, .05, .22), (0, .24, .8), (-.15, 0, 0), GREYW)
for x in (-.7, .7):
    w.box((.1, .42, .46), (x, -.04, .23), col=DARKW)
    w.box((.08, .07, .62), (x, .22, .62), (-.15, 0, 0), DARKW)
w.box((.14, .14, 1.7), (1.5, .1, .85), col=DARKW)
c.box((.4, .01, .52), (1.5, .01, 1.35), (0, .05, 0), rgb('#ded3b0'))
for x, z, a, b_ in ((1.42, 1.32, .02, .34), (1.42, 1.52, .05, .05), (1.6, 1.3, .05, .3), (1.6, 1.47, .07, .05)):
    c.box((a, .014, b_), (x, .005, z), col=rgb('#2a2c30'))
add('seat', .5, bevel=.01, wood=w, cloth=c)

m, g, w = MB(), MB(), MB()                                           # lamp post
w.lathe([(.2, -.3), (.18, .1), (.09, .3), (.08, 2.5)], None, grain('#3f4a4a', '#5e4636', 3), 10)
m.path([(0, 0, 2.4), (0, -.1, 2.75), (0, -.45, 2.85), (0, -.6, 2.7)], .035, IRON, 7)
m.lathe([(.05, 2.68), (.2, 2.56), (.2, 2.53)], Matrix.Translation((0, -.6, 0)), IRON, 8, False)
m.lathe([(.15, 2.1), (.17, 2.16), (.001, 2.16)], Matrix.Translation((0, -.6, 0)), IRON, 8, False)
for i in range(4):
    a = i * math.pi / 2 + .78
    m.tube((.15 * math.cos(a), -.6 + .15 * math.sin(a), 2.12), (.18 * math.cos(a), -.6 + .18 * math.sin(a), 2.55), .014, col=IRON, n=4)
add('post', .5, metal=m, paint=w)
g.ball(.1, (0, -.6, 2.32), (1, 1, 1.5), rgb('#ffcf7a'), 10)
add('postglow', 0, glow=g)

w = MB()                                                             # fence, 4 m along X
for i in range(4):
    w.box((.12, .12, 1.15), (-1.9 + i * 1.27, 0, .5), (.08 * math.sin(i * 4), .1 * math.sin(i * 7), 0), DARKW)
for z in (.45, .85):
    w.box((4.1, .05, .13), (0, -.07, z), (0, .03 * (1 if z > .5 else -2), 0), GREYW)
add('fence', .4, wood=w)

for o in (0, 1):                                                     # crate, closed and open
    w, m = MB(), MB()
    for s in (-1, 1):
        for i in range(4):
            w.box((1, .05, .2), (0, s * .37, .12 + i * .21), col=WOOD)
            w.box((.05, .7, .2), (s * .48, 0, .12 + i * .21), col=WOOD)
        for x in (-.46, .46):
            w.box((.1, .04, .86), (x, s * .41, .44), col=DARKW)
    w.box((.96, .7, .05), (0, 0, .05), col=DARKW)
    for i in range(4):
        x, z, r = (-.37 + i * .25, .87, 0) if not o else (-.3 + i * .2, .12 + .05 * i, .3 * i)
        w.box((.24, .84, .04), (x, 0 if not o else -.75, z), (0 if not o else .25, 0, r), WOOD)
    for x in (-.4, .4):
        m.box((.05, .02, .05), (x, -.43, .8), col=IRON)
    add(f'crate{o}', .6, bevel=.006, wood=w, metal=m)

m, w = MB(), MB()                                                    # buoy, sign
m.lathe([(.05, -.5), (.6, 0), (.7, .35), (.4, .6), (.1, .7), (.06, 1.8)], None, grain('#93402c', '#5b3a2c', 1.5), 18)
m.ball(.13, (0, 0, 1.85), col=IRON, n=8)
add('buoy', .8, metal=m)
w.box((.13, .13, 2.1), (0, 0, 1), (.05, .04, 0), DARKW)
w.box((1.1, .05, .26), (.4, -.08, 1.75), (0, .06, 0), GREYW)
w.box((.9, .05, .24), (-.3, -.08, 1.4), (0, -.05, 0), GREYW)
add('sign', .4, wood=w)
w, m = MB(), MB()                                                    # rack with fishing nets
for x in (-1.5, 1.5):
    w.tube((x, -.3, 0), (x, 0, 1.9), .06, .05, DARKW, 6)
    w.tube((x, .35, 0), (x, 0, 1.9), .06, .05, DARKW, 6)
w.tube((-1.8, 0, 1.85), (1.8, 0, 1.85), .05, col=GREYW, n=6)
for i in range(12):
    x = -1.35 + i * .245
    m.path([(x, 0, 1.85), (x + .1, -.12 * math.sin(i), 1.2), (x + .05, .05, .5 + .3 * abs(math.sin(i * 1.3)))], .012, lambda t, p: rgb('#8d8a70', .35 * t), 4)
for z in (1.5, 1.2, .9):
    m.path([(-1.35 + i * .27, .03 * math.sin(i * 2 + z), z - .15 * math.sin(i / 10 * math.pi)) for i in range(11)], .01, rgb('#8d8a70', .15), 4)
add('nets', .4, wood=w, cloth=m)

for i, (L, W, H) in enumerate(((8, 6, 5), (6.5, 6, 7.5))):           # village houses, only seen as shadows
    w, g = MB(weld=True), MB()
    w.box((L, W, H + 1.5), (0, 0, H / 2 - .75), col=grain('#5f625c', '#3f423f', .7))
    q = [V((x * (L / 2 + .4), y, z)) for x in (-1, 1) for y, z in ((-W / 2 - .5, H - .2), (W / 2 + .5, H - .2), (0, H + W * .62))]
    for f in ((0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)):
        w.quad([q[k] for k in f], grain('#2f3132', '#232425', 1), False)
    w.box((.9, .9, 2.4), (L * .28, W * .15, H + W * .5), col=rgb('#4a3f39'))
    for z in range(int(H // 2.6)):
        for x in (-.28, .28):
            w.box((1.0, .1, 1.3), (x * L, -W / 2 - .02, 1.4 + z * 2.6), col=rgb('#101416'))
    add(f'house{i}', 1.8, rays=12, paint=w)
w = MB(weld=True)
w.box((7, 13, 7), (0, 4, 2.5), col=grain('#646660', '#454842', .7))
for f in (((-4, -2.8, 5.8), (-4, 10.8, 5.8), (0, 10.8, 10), (0, -2.8, 10)), ((4, 10.8, 5.8), (4, -2.8, 5.8), (0, -2.8, 10), (0, 10.8, 10)), ((-3.5, 10.5, 6), (3.5, 10.5, 6), (0, 10.5, 9.7)), ((3.5, -2.5, 6), (-3.5, -2.5, 6), (0, -2.5, 9.7))):
    w.quad(f, rgb('#2c2e2f'), False)
w.box((4, 4, 16), (0, -4, 7), col=grain('#646660', '#454842', .7))
w.cone(3.1, .02, 8, (0, -4, 19), (0, 0, math.pi / 4), rgb('#2c2e2f'), 4, smooth=False)
w.box((.12, .12, 1.6), (0, -4, 23.6), col=rgb('#1c1c1c'))
w.box((.8, .12, .12), (0, -4, 23.8), col=rgb('#1c1c1c'))
for s in (0, 1):
    w.box((1.3, 4.1, 2.2) if s else (4.1, 1.3, 2.2), (0, -4, 12), col=rgb('#0d1012'))
add('church', 2, rays=12, paint=w)
done('places')
