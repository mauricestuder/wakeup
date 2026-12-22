"""The underwater base, one group per part, and the sunken station (the same parts, broken).
The front is -Y, that side looks at the camera. Every part is about 6 wide and stands on z = 0."""
from lib import *

reset(5)
n_out = 0
WHITE, GREY, DARK = rgb('#d5dad6'), rgb('#6d777c'), rgb('#23292d')
ORANGE, YEL, WARM = rgb('#e2701c'), rgb('#f0a512'), rgb('#ffb45a')
CYAN, GREEN, RED = rgb('#5ae8ff'), rgb('#6aff9a'), rgb('#ff3a20')
T = Matrix.Translation
AX = Matrix.Rotation(math.pi / 2, 4, 'Y')       # lathe along +X
AY = Matrix.Rotation(math.pi / 2, 4, 'X')       # lathe along -Y (towards the camera)


def add(name, ao=1.3, **parts):
    global n_out
    objs = [b.obj(f'{name}_{m}', m, .03 if m in ('paint', 'metal', 'rust') else 0) for m, b in parts.items()]
    finish(objs, ao=ao, strength=.8, ground=0, rays=20)
    group(name, objs, (n_out * 8, 0, 0))
    for o in objs:
        o.location = (0, 0, 0)
    n_out += 1


def legs(m, w=1.6, d=1.1, h=1.0):
    for x in (-w, w):
        for y in (-d, d):
            m.tube((x * 1.2, y * 1.25, -.6), (x, y, h), .1, col=GREY)
            m.lathe([(.38, -.1), (.34, .08), (.12, .16)], T((x * 1.16, y * 1.2, 0)), DARK, 12)


def ring(m, M, r, w=.12, col=GREY, n=28):
    m.lathe([(r - .06, -w), (r + .08, -w * .7), (r + .08, w * .7), (r - .06, w)], M, col, n)


def window(m, g, x, y, z, r=.42, col=WARM, tilt=0):
    M = T((x, y, z)) @ Matrix.Rotation(tilt, 4, 'X') @ AY
    m.lathe([(r, -.1), (r + .13, -.08), (r + .13, .08), (r, .1)], M, GREY, 22)
    for i in range(8):
        a = i * math.pi / 4
        m.ball(.03, M @ V(((r + .07) * math.cos(a), (r + .07) * math.sin(a), .08)), col=DARK, n=5)
    g.lathe([(r, 0), (.01, .02)], M, col, 20)


def can(p, m, L=4.4, r=1.45, z=2.1, col=WHITE, stripe=ORANGE):
    """Lying cylinder with round ends."""
    h = L / 2
    p.lathe([(.02, -h - .55), (r * .5, -h - .48), (r * .85, -h - .22), (r, -h + .1), (r, -h + .7), (r, -h + .72), (r, h - .72), (r, h - .7), (r, h - .1), (r * .85, h + .22), (r * .5, h + .48), (.02, h + .55)],
            T((0, 0, z)) @ AX, lambda q: stripe if abs(q.x) > h - .69 and abs(q.x) < h - .05 else col, 36)
    for x in (-h + .1, -h + .75, h - .75, h - .1):
        ring(m, T((x, 0, z)) @ AX, r, .08)


def ends(m, x, z=2.1):
    for s in (-1, 1):
        m.lathe([(.5, -.2), (.72, -.2), (.72, .2), (.5, .2)], T((s * x, 0, z)) @ AX, GREY, 20)


# --- dock: the first building, you always have it
p, m, g, gl = MB(), MB(), MB(), MB()
p.lathe([(2.3, .9), (2.45, 1.2), (2.45, 2.7), (2.3, 3.0), (2.0, 3.5), (1.4, 4.0), (.7, 4.25), (.02, 4.3)], None, lambda q: ORANGE if 2.45 < q.z < 2.95 else WHITE, 40)
ring(m, T((0, 0, 1.15)), 2.45, .12)
ring(m, T((0, 0, 2.55)), 2.45, .08)
m.lathe([(2.3, .9), (1.2, .5), (.02, .45)], None, DARK, 24)
legs(m, 1.7, 1.3, .9)
ends(m, 2.62)
M = T((0, -2.35, 1.85)) @ AY                    # round docking port
m.lathe([(.85, -.2), (1.12, -.15), (1.15, .35), (1.0, .5), (.82, .5), (.8, .1)], M, YEL, 30)
for i in range(12):
    a = i * math.pi / 6
    m.box((.1, .16, .1), M @ V((1.0 * math.cos(a), 1.0 * math.sin(a), .52)), col=DARK)
g.lathe([(.8, .1), (.01, .1)], M, rgb('#ffcf7a'), 24)
g.lathe([(.86, .5), (.93, .53), (.97, .5)], M, GREEN, 30)
for a in (-1.05, 1.05):
    x, y = 2.42 * math.sin(a), -2.42 * math.cos(a)
    g.ball(.33, (x * .97, y * .97, 1.9), col=WARM, n=16)
    ring(m, T((x, y, 1.9)) @ Matrix.Rotation(a, 4, 'Z') @ AY, .35, .06)
m.lathe([(.7, 4.2), (.75, 4.5), (.6, 4.6), (.02, 4.62)], None, GREY, 20)
m.tube((0, 0, 4.6), (0, 0, 6.2), .05, col=GREY)
m.tube((-.5, 0, 5.4), (.5, 0, 5.4), .035, col=GREY)
g.ball(.13, (0, 0, 6.3), col=RED, n=10)
add('dock', paint=p, metal=m, glow=g)

# --- workshop: cylinder with a crane and gears
p, m, g = MB(), MB(), MB()
can(p, m)
legs(m)
ends(m, 2.9)
for x in (-.75, .75):
    window(m, g, x, -1.46, 2.2)
m.tube((1.4, 0, 3.4), (1.4, 0, 4.9), .14, col=YEL)
m.box((3.4, .22, .26), (.2, 0, 4.95), col=YEL)
for i in range(6):
    m.tube((-1.3 + i * .5, 0, 4.8), (-1.05 + i * .5, 0, 5.25), .03, col=DARK, n=5)
m.tube((-1.4, 0, 5.25), (1.8, 0, 5.25), .04, col=YEL)
m.tube((-1.2, 0, 4.9), (-1.2, 0, 4.1), .025, col=DARK, n=5)
m.path([(-1.2, 0, 4.1), (-1.05, 0, 3.95), (-1.15, 0, 3.78), (-1.32, 0, 3.85)], .05, GREY, 6)
for x, z, r in ((-1.7, .75, .5), (1.75, .7, .42)):
    m.lathe([(.12, -.08), (r, -.08), (r, .08), (.12, .08)], T((x, -1.35, z)) @ AY, rgb('#a8743a'), 20)
    for i in range(10):
        a = i * math.pi / 5
        m.box((.12, .14, .14), (x + r * math.cos(a), -1.35, z + r * math.sin(a)), (0, -a, 0), rgb('#a8743a'))
add('workshop', paint=p, metal=m, glow=g)

# --- storage: stacked containers in a frame
p, m, g = MB(), MB(), MB()
for i, (x, z, c) in enumerate(((-1.25, 1.75, rgb('#2f7f8f')), (1.25, 1.75, ORANGE), (-1.25, 3.35, YEL), (1.25, 3.35, rgb('#4c7a4a')))):
    p.box((2.25, 2.4, 1.4), (x, 0, z), col=c)
    for k in range(7):
        p.box((.1, .08, 1.15), (x - .84 + k * .28, -1.22, z), col=mix(c, DARK, .25))
    g.box((.3, .04, .1), (x + .8, -1.26, z + .5), col=GREEN)
for x in (-2.45, 0, 2.45):
    for y in (-1.25, 1.25):
        m.box((.14, .14, 4.7), (x, y, 1.85), col=GREY)
for z in (.95, 2.55, 4.15):
    m.box((5.1, .12, .14), (0, -1.25, z), col=GREY)
    m.box((5.1, .12, .14), (0, 1.25, z), col=GREY)
ends(m, 2.6)
m.box((.7, 1, 1), (-2.65, 0, 2.1), col=GREY)
m.box((.7, 1, 1), (2.65, 0, 2.1), col=GREY)
add('storage', paint=p, metal=m, glow=g)

# --- oxygen plant: glass tank with green plants, pressure balls
p, m, g, gl, pl = MB(), MB(), MB(), MB(), MB()
m.lathe([(1.75, .8), (1.8, 1.0), (1.8, 1.35), (1.6, 1.45)], None, GREY, 32)
p.lathe([(1.68, 1.3), (1.72, 1.7), (1.6, 1.75)], None, WHITE, 32)
gl.lathe([(1.6, 1.7), (1.6, 3.8), (1.4, 4.3), (.8, 4.7), (.02, 4.8)], None, rgb('#a8ffe0'), 32)
g.lathe([(1.3, 1.76), (.01, 1.8)], None, rgb('#3affa0'), 24)
for i in range(16):
    a, r = i * 2.4, .25 + .9 * math.sqrt(i / 16)
    h = 1.2 + .9 * math.sin(i * 1.7) ** 2
    q = V((r * math.cos(a), r * math.sin(a), 1.75))
    for k in range(4):
        d = V((math.cos(a + k * 1.6), math.sin(a + k * 1.6), 0))
        z = V((0, 0, h * (.4 + k * .2)))
        pl.quad([q + z * .8, q + z + d * .25 + V((-d.y, d.x, 0)) * .12, q + z + d * .55 + V((0, 0, .15)), q + z + d * .25 - V((-d.y, d.x, 0)) * .12], mix(rgb('#2f8a3a'), rgb('#a8e85a'), k / 4))
    pl.tube(q, q + V((0, 0, h)), .025, col=rgb('#2f8a3a'), n=4)
ring(m, T((0, 0, 3.8)), 1.6, .06)
for i in range(6):
    a = i * math.pi / 3
    m.tube((1.62 * math.cos(a), 1.62 * math.sin(a), 1.5), (1.62 * math.cos(a), 1.62 * math.sin(a), 3.8), .04, col=GREY, n=6)
for s in (-1, 1):
    p.ball(.7, (s * 2.35, -.4, 1.15), col=rgb('#5ab0d8'), n=20)
    ring(m, T((s * 2.35, -.4, 1.15)), .7, .05)
    m.tube((s * 1.6, 0, 1.15), (s * 2.2, -.2, 1.15), .1, col=GREY)
    m.tube((s * 1.5, 0, 2.1), (s * 2.7, 0, 2.1), .5, col=GREY, n=18)
legs(m, 1.2, 1.1, .9)
ends(m, 2.8)
add('oxygen', paint=p, metal=m, glow=g, glass=gl, plant=pl)

# --- generator: turbine drum with glowing coils
p, m, g = MB(), MB(), MB()
can(p, m, 3.6, 1.35, 2.1, rgb('#9aa4a6'), YEL)
legs(m)
ends(m, 2.7)
for x in (-.75, -.25, .25, .75):
    g.lathe([(1.36, -.09), (1.44, -.05), (1.44, .05), (1.36, .09)], T((x, 0, 2.1)) @ AX, CYAN, 32)
    ring(m, T((x + .25, 0, 2.1)) @ AX, 1.38, .06, DARK)
for s in (-1, 1):
    m.path([(s * 1.4, -1.1, 2.6), (s * 1.4, -1.6, 2.2), (s * 1.4, -1.7, 1.0), (s * 1.2, -1.9, -.2)], .14, rgb('#a8743a'), 10)
    m.lathe([(.3, 3.3), (.36, 3.4), (.36, 4.1), (.5, 4.2), (.5, 4.35), (.2, 4.4)], T((s * .8, 0, 0)), GREY, 16)
    g.ball(.2, (s * .8, 0, 4.45), col=CYAN, n=10)
add('generator', paint=p, metal=m, glow=g)

# --- lab: ball with a big window and a dish
p, m, g = MB(), MB(), MB()
p.ball(1.95, (0, 0, 2.3), col=lambda q: ORANGE if abs(q.z - 3.1) < .2 else WHITE, n=36)
ring(m, T((0, 0, 2.3)), 1.96, .1)
window(m, g, 0, -1.82, 2.15, .85, CYAN, .05)
for s in (-1, 1):
    window(m, g, s * 1.25, -1.42, 2.85, .24)
m.tube((-.85, -1.86, 2.15), (.85, -1.86, 2.15), .05, col=GREY)
m.tube((0, -1.86, 1.3), (0, -1.86, 3.0), .05, col=GREY)
legs(m, 1.3, 1.1, 1.2)
ends(m, 2.6)
for s in (-1, 1):
    m.tube((s * 1.6, 0, 2.1), (s * 2.6, 0, 2.1), .5, col=GREY, n=18)
m.tube((.6, 0, 4), (.6, 0, 5), .07, col=GREY)
m.lathe([(.05, -.1), (.5, .02), (.85, .3), (.8, .32), (.45, .08), (.05, 0)], T((.6, 0, 5.05)) @ Matrix.Rotation(.7, 4, 'X') @ Matrix.Rotation(.3, 4, 'Y'), WHITE, 22)
g.ball(.09, (.6, -.45, 5.5), col=GREEN, n=8)
add('lab', paint=p, metal=m, glow=g)

# --- light tower
p, m, g = MB(), MB(), MB()
for i in range(3):
    a = i * 2.094 + .5
    m.tube((1.2 * math.cos(a), 1.2 * math.sin(a), -.5), (.35 * math.cos(a), .35 * math.sin(a), 7), .09, .06, GREY)
    for k in range(5):
        r1, r2 = 1.2 - .85 * (k * 1.4 + .5) / 7.5, 1.2 - .85 * (k * 1.4 + 1.9) / 7.5
        b2 = a + 2.094
        m.tube((r1 * math.cos(a), r1 * math.sin(a), k * 1.4), (r2 * math.cos(b2), r2 * math.sin(b2), k * 1.4 + 1.4), .035, col=GREY, n=5)
p.lathe([(.7, 6.9), (.75, 7.1), (.6, 7.2)], None, YEL, 20)
g.lathe([(.5, 7.2), (.55, 7.5), (.5, 7.9), (.01, 7.95)], None, rgb('#fff2c8'), 20)
p.lathe([(.7, 7.9), (.75, 8.0), (.4, 8.35), (.02, 8.45)], None, YEL, 20)
ends(m, .9, .6)
m.tube((-2.8, 0, 2.1), (2.8, 0, 2.1), .3, col=GREY, n=12)
add('light', paint=p, metal=m, glow=g)

# --- aquarium
p, m, g, gl, s2 = MB(), MB(), MB(), MB(), MB()
p.box((5, 2.6, .5), (0, 0, 1.1), col=WHITE)
p.box((5, 2.6, .35), (0, 0, 4.1), col=ORANGE)
gl.box((4.7, 2.3, 2.7), (0, 0, 2.65), col=rgb('#8ae0ff'))
g.box((4.4, .3, .06), (0, 0, 3.9), col=rgb('#c8f4ff'))
for x in (-2.4, 0, 2.4):
    for y in (-1.2, 1.2):
        m.box((.14, .14, 2.9), (x, y, 2.6), col=GREY)
r = random.Random(4)
for i in range(9):
    s2.ico(r.uniform(.2, .45), (r.uniform(-2, 2), r.uniform(-.7, .7), 1.4), 2, mix(rgb('#8a7a5a'), rgb('#d8c89a'), r.random()), fn=rock_fn(i))
legs(m, 2, 1, 1)
ends(m, 2.7)
add('aquarium', paint=p, metal=m, glow=g, glass=gl, rock=s2)

# --- connecting tube, 3 long, along X
p, m, g = MB(), MB(), MB()
m.lathe([(.55, -1.5), (.55, 1.5)], T((0, 0, 2.1)) @ AX, rgb('#a7b0b0'), 20)
for i in range(6):
    ring(m, T((-1.25 + i * .5, 0, 2.1)) @ AX, .56, .05)
g.lathe([(.16, .0), (.01, .02)], T((0, -.6, 2.15)) @ AY, WARM, 14)
add('tube', metal=m, glow=g)

# --- living quarters: long cabin with a row of round windows and a small balcony
p, m, g = MB(), MB(), MB()
can(p, m, 4.2, 1.5, 2.15, WHITE, rgb('#2f7f8f'))
legs(m)
ends(m, 2.8)
for x in (-1.25, -.42, .42, 1.25):
    window(m, g, x, -1.48, 2.35, .3)
p.lathe([(1.0, 3.45), (1.05, 3.6), (1.05, 4.3), (.8, 4.75), (.02, 4.9)], None, lambda q: rgb('#2f7f8f') if q.z < 3.75 else WHITE, 30)
for a in (-.6, .6):
    window(m, g, 1.04 * math.sin(a), -1.04 * math.cos(a), 4.0, .22)
add('quarters', paint=p, metal=m, glow=g)

# --- greenhouse: long glass roof over beds of plants
p, m, g, gl, pl = MB(), MB(), MB(), MB(), MB()
p.box((5, 2.8, .7), (0, 0, 1.2), col=WHITE)
p.box((5.06, 2.86, .16), (0, 0, 1.42), col=rgb('#4c9a5a'))
arch = [(1.35 * math.cos(math.pi * i / 10), 1.6 + 2.1 * math.sin(math.pi * i / 10)) for i in range(11)]
for i in range(10):
    (a0, b0), (a1, b1) = arch[i], arch[i + 1]
    gl.quad([(-2.4, a0, b0), (2.4, a0, b0), (2.4, a1, b1), (-2.4, a1, b1)], rgb('#a8ffd8'))
for x in (-2.42, -.8, .8, 2.42):
    m.path([(x, a, b) for a, b in arch], .06, GREY, 6)
m.tube((-2.42, 0, 3.7), (2.42, 0, 3.7), .06, col=GREY)
g.box((4.4, .12, .06), (0, 0, 3.5), col=rgb('#ffe0b0'))
r = random.Random(7)
for i in range(22):
    q = V((-2.1 + 4.2 * (i % 11) / 10, -.55 if i < 11 else .55, 1.55))
    h = r.uniform(.7, 1.3)
    c = mix(rgb('#3a9a44'), rgb('#b4e860'), r.random())
    pl.tube(q, q + V((0, 0, h)), .03, col=rgb('#2f8a3a'), n=4)
    for k in range(5):
        a = k * 1.26 + i
        d = V((math.cos(a), math.sin(a), 0))
        e = V((-d.y, d.x, 0)) * .13
        z = q + V((0, 0, h * (.45 + k * .13)))
        pl.quad([z, z + d * .22 + e, z + d * .46 + V((0, 0, .12)), z + d * .22 - e], c)
    if i % 3 == 0:
        p.ball(.11, q + V((.1, -.1, h * .8)), col=rgb('#ff6a4a'), n=8)
legs(m, 2, 1, 1)
ends(m, 2.7)
add('garden', paint=p, metal=m, glow=g, glass=gl, plant=pl)


# --- drone and drone bay: open hangar with a launch hatch
def drone(p, m, g, M):
    p.ball(.42, scale=(1, .8, .7), col=YEL, n=16, M=M)
    g.ball(.16, (0, -.34, 0), col=CYAN, n=12, M=M)
    for s in (-1, 1):
        m.lathe([(.2, -.12), (.26, -.1), (.26, .1), (.2, .12)], M @ T((s * .52, .05, 0)), DARK, 14)
    m.tube(M @ V((0, 0, .3)), M @ V((0, .1, .55)), .025, col=GREY)


p, m, g = MB(), MB(), MB()
p.box((4.8, 2.5, .4), (0, .1, 1.1), col=GREY)
p.box((4.8, .3, 2.6), (0, 1.2, 2.4), col=WHITE)
p.box((4.8, 2.5, .35), (0, .1, 3.8), col=YEL)
for s in (-1, 1):
    p.box((.35, 2.5, 2.6), (s * 2.25, .1, 2.4), col=WHITE)
p.box((.2, 2.3, 2.4), (0, .1, 2.4), col=GREY)
g.box((4.2, .08, .1), (0, -.9, 3.58), col=WARM)
for x in (-1.12, 1.12):
    drone(p, m, g, T((x, -.2, 1.95)))
    m.lathe([(.3, 1.3), (.5, 1.32), (.5, 1.42), (.3, 1.44)], T((x, -.2, 0)), DARK, 16)
m.tube((1.6, .4, 3.9), (1.6, .4, 5.0), .05, col=GREY)
g.ball(.1, (1.6, .4, 5.05), col=GREEN, n=8)
legs(m, 1.9, .9, .9)
ends(m, 2.65)
add('drones', paint=p, metal=m, glow=g)
p, m, g = MB(), MB(), MB()
drone(p, m, g, T((0, 0, 0)))
add('drone', paint=p, metal=m, glow=g)

# --- reactor: glowing core held by three arms
p, m, g, gl = MB(), MB(), MB(), MB()
p.lathe([(2.1, .7), (2.2, .95), (2.0, 1.5), (1.2, 1.9), (.02, 1.95)], None, lambda q: YEL if 1.0 < q.z < 1.35 else WHITE, 36)
p.lathe([(1.0, 4.5), (1.35, 4.65), (1.25, 5.0), (.6, 5.3), (.02, 5.35)], None, WHITE, 30)
g.lathe([(.5, 1.9), (.72, 2.5), (.8, 3.2), (.72, 3.9), (.5, 4.5)], None, rgb('#ff5a9a'), 28)
gl.lathe([(1.15, 1.9), (1.2, 2.2), (1.2, 4.3), (1.1, 4.6)], None, rgb('#ffc0dc'), 32)
for i in range(3):
    a = i * 2.094 + .52
    m.path([(1.7 * math.cos(a), 1.7 * math.sin(a), 1.3), (1.75 * math.cos(a), 1.75 * math.sin(a), 3.0), (1.2 * math.cos(a), 1.2 * math.sin(a), 4.75)], .15, GREY, 10)
for z in (2.6, 3.8):
    ring(m, T((0, 0, z)), 1.2, .06)
for s in (-1, 1):
    m.tube((s * 1.6, 0, 1.4), (s * 2.7, 0, 2.1), .4, col=GREY, n=16)
legs(m, 1.4, 1.1, .8)
ends(m, 2.75)
add('reactor', paint=p, metal=m, glow=g, glass=gl)

# --- command dome: the last building, a big glass dome with a deck inside
p, m, g, gl = MB(), MB(), MB(), MB()
GOLD = rgb('#e8b64a')
p.lathe([(2.3, .7), (2.7, 1.0), (2.75, 1.8), (2.6, 2.1), (2.3, 2.15)], None, lambda q: GOLD if 1.75 < q.z < 2.0 else WHITE, 44)
p.lathe([(2.4, 2.1), (.02, 2.15)], None, GREY, 36)
gl.lathe([(2.55 * math.cos(i * math.pi / 20), 2.1 + 3.3 * math.sin(i * math.pi / 20)) for i in range(11)][:-1] + [(.02, 5.4)], None, rgb('#a8ecff'), 40)
for i in range(8):
    a = i * math.pi / 4 + .39
    m.path([(2.57 * math.cos(t) * math.cos(a), 2.57 * math.cos(t) * math.sin(a), 2.1 + 3.32 * math.sin(t)) for t in [k * math.pi / 16 for k in range(9)]], .05, GOLD, 6)
for i in range(7):
    a = -math.pi / 2 + (i - 3) * .42
    g.ball(.14, (2.74 * math.cos(a), 2.74 * math.sin(a), 1.4), col=WARM, n=10)
p.lathe([(.5, 2.15), (.42, 3.0), (.8, 3.1), (.8, 3.2), (.02, 3.22)], None, WHITE, 20)
g.ball(.5, (0, 0, 3.85), col=rgb('#5ac8ff'), n=18)
p.lathe([(.5, 5.3), (.4, 5.6), (.02, 5.7)], None, GOLD, 20)
m.tube((0, 0, 5.6), (0, 0, 7), .05, col=GOLD)
g.ball(.16, (0, 0, 7.1), col=WARM, n=10)
legs(m, 1.8, 1.4, .9)
ends(m, 2.85)
add('dome', paint=p, metal=m, glow=g, glass=gl)

# --- second floor: a platform on four posts with a lift behind it
p, m, g = MB(), MB(), MB()
p.box((6.2, 3.6, .3), (0, 0, 6.05), col=WHITE)
p.box((6.24, .1, .16), (0, -1.8, 6.05), col=ORANGE)
for x in (-2.95, 2.95):
    for y in (-1.6, 1.6):
        m.tube((x, y, -.6), (x, y, 5.95), .13, col=GREY, n=10)
    m.tube((x, 1.6, .6), (x, -1.6, 5.6), .06, col=GREY, n=6)
m.tube((0, 1.9, 1.5), (0, 1.9, 8.2), .5, col=rgb('#a7b0b0'), n=18)
for z in (2.4, 3.6, 4.8, 6.6, 7.6):
    ring(m, T((0, 1.9, z)), .52, .05)
add('deck', paint=p, metal=m)

# --- what a building gets when it is upgraded: a lit platform (level 2), golden lamps (level 3)
p, m, g = MB(), MB(), MB()
p.box((5.7, 3.7, .35), (0, 0, .1), col=GREY)
p.box((5.74, 3.74, .1), (0, 0, .16), col=ORANGE)
g.box((5.2, .05, .08), (0, -1.88, .02), col=WARM)
add('plinth2', paint=p, metal=m, glow=g)
m, g = MB(), MB()
for x in (-2.7, 2.7):
    m.tube((x, -1.7, 0), (x, -1.7, 1.5), .07, col=GREY)
    m.lathe([(.05, 1.4), (.26, 1.5), (.26, 1.56), (.05, 1.6)], T((x, -1.7, 0)), GOLD, 16)
    m.lathe([(.26, 2.0), (.2, 2.12), (.02, 2.2)], T((x, -1.7, 0)), GOLD, 16)
    g.ball(.2, (x, -1.7, 1.8), col=rgb('#ffd890'), n=12)
add('plinth3', metal=m, glow=g)

# --- building spot marker
g, m = MB(), MB()
m.lathe([(1.5, 0), (1.6, .15), (1.4, .2), (1.3, .05)], None, GREY, 28)
g.lathe([(1.42, .2), (1.5, .24), (1.56, .2)], None, CYAN, 28)
for i in range(4):
    a = i * math.pi / 2 + .78
    g.ball(.09, (1.5 * math.cos(a), 1.5 * math.sin(a), .45), col=CYAN, n=8)
    m.tube((1.5 * math.cos(a), 1.5 * math.sin(a), 0), (1.5 * math.cos(a), 1.5 * math.sin(a), .42), .04, col=GREY, n=6)
add('spot', metal=m, glow=g)

# --- the sunken station: rusty, broken open, one light still on
b, m, g = MB(), MB(), MB()
RUST, OLD = rgb('#7a4022'), rgb('#7f8a86')
rust = lambda q: mix(OLD, RUST, .55 + 1.1 * noise.noise(q * .6) + .4 * noise.noise(q * 2.5))
hole = lambda q: noise.noise(q * .55 + V((3, 1, 7))) > .33


def broken(prof, M, n=48):
    k0 = len(b.bm.faces)
    b.lathe(prof, M, rust, n)
    b.bm.faces.ensure_lookup_table()
    dead = [f for f in b.bm.faces[k0:] if hole(f.calc_center_median())]
    bmesh.ops.delete(b.bm, geom=dead, context='FACES')


steps = lambda a, z, n: [a + (z - a) * i / n for i in range(n + 1)]
M1 = T((-7, 0, 3)) @ Matrix.Rotation(.12, 4, 'Y')
broken([(3.4 * math.cos(x), 3.0 * math.sin(x)) for x in steps(-.7, 1.5, 14)], M1)
broken([(1.9, x) for x in steps(-5, 5, 22)], T((3, 0, 2.6)) @ Matrix.Rotation(-.1, 4, 'Y') @ AX)
broken([(1.1, x) for x in steps(-1.6, 1.6, 8)], T((-2.9, 0, 2.7)) @ AX, 28)
broken([(1.6, x) for x in steps(0, 6.5, 14)], T((10, .5, .2)) @ Matrix.Rotation(.45, 4, 'Y'), 36)
for x in (-1.6, .2, 2, 3.8, 5.6, 7.6):
    ring(m, T((x, 0, 2.6 + (x - 3) * .1)) @ AX, 1.93, .1, rgb('#4a3a32'), 32)
for i in range(7):
    a = i * .9
    m.tube((-7 + 3.3 * math.cos(a), 3.3 * math.sin(a), 0), (-7 + 1.2 * math.cos(a), 1.2 * math.sin(a), 5.4), .09, col=rgb('#4a3a32'))
r = random.Random(9)
for i in range(16):
    x = r.uniform(-11, 13)
    m.box((r.uniform(.3, 1.5), r.uniform(.3, 1), .07), (x, r.uniform(-3.5, -1.5), r.uniform(0, .25)), (r.uniform(-.4, .4), r.uniform(-.5, .5), r.uniform(0, 3)), rust(V((x, i, 0))))
for x, z in ((.4, 2.6), (2.4, 2.8), (4.4, 3.0)):
    m.lathe([(.45, -.1), (.6, -.08), (.6, .1), (.45, .12)], T((x, -1.9, z)) @ AY, rgb('#5a4a42'), 20)
g.lathe([(.45, 0), (.01, .02)], T((4.4, -1.9, 3.0)) @ AY, rgb('#ffa04a'), 18)
m.tube((-7, 0, 6), (-6.2, .3, 10), .09, .04, rgb('#5a4a42'))
m.tube((-7.2, 0, 8), (-5.6, 0, 8.3), .04, col=rgb('#5a4a42'))
g.ball(.14, (-6.2, .3, 10.05), col=RED, n=8)
add('station', rust=b, metal=m, glow=g)
done('base')
