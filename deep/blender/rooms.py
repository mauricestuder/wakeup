"""Inside the base: a shell that every room shares, and the furniture of each building.
Seen from the front like a doll's house. A room is 10 wide (x -5..5), 5.2 high and 5.2 deep: y = 0 is the open front,
y = 5.2 the back wall, z = 0 the floor. People walk at y = 1.3, so furniture stays behind y = 2.1."""
from lib import *

reset(8)
n_out = 0
WHITE, GREY, DARK = rgb('#d9ded9'), rgb('#7c878c'), rgb('#262c31')
WALL, WALL2, FLOOR = rgb('#b9c4c2'), rgb('#8fa0a2'), rgb('#59646a')
ORANGE, YEL, TEAL = rgb('#e2701c'), rgb('#f0a512'), rgb('#2f7f8f')
WARM, CYAN, GREEN, RED, PINK = rgb('#ffcf8a'), rgb('#5ae8ff'), rgb('#6aff9a'), rgb('#ff3a20'), rgb('#ff5a9a')
WOODC, COPPER, GOLD, PAPER = rgb('#8a5a32'), rgb('#b87840'), rgb('#e8b64a'), rgb('#efe6cf')
SCREEN = rgb('#1f6f8a')
T = Matrix.Translation
RX, RZ = (lambda a: Matrix.Rotation(a, 4, 'X')), (lambda a: Matrix.Rotation(a, 4, 'Z'))
AX, AY = Matrix.Rotation(math.pi / 2, 4, 'Y'), Matrix.Rotation(math.pi / 2, 4, 'X')


def add(name, ao=1.2, rays=16, **parts):
    global n_out
    objs = [b.obj(f'{name}_{m}', m, .025 if m in ('paint', 'metal', 'wood') else 0) for m, b in parts.items() if len(b.bm.faces)]
    finish(objs, ao=ao, strength=.75, ground=0 if name not in ('shell', 'corridor', 'cap', 'lift') else None, rays=rays)
    group(name, objs, (n_out * 12, 0, 0))
    for o in objs:
        o.location = (0, 0, 0)
    n_out += 1


def ring(m, M, r, w=.1, t=.08, col=GREY, n=26):
    m.lathe([(r - t, -w), (r + t, -w * .7), (r + t, w * .7), (r - t, w)], M, col, n)


def screen(m, g, x, y, z, w, h, col=CYAN, tilt=0, lines=4, seed=1):
    """A monitor with some bright lines on it. It looks to the front."""
    M = T((x, y, z)) @ RX(tilt)
    m.box((w + .16, .12, h + .16), (0, .07, 0), col=DARK, M=M)
    g.box((w, .02, h), (0, 0, 0), col=SCREEN, M=M)
    r = random.Random(seed)
    for i in range(lines):
        L = w * r.uniform(.25, .8)
        g.box((L, .02, h * .07), (-w * .42 + L / 2, -.015, h * (.36 - i * .72 / max(1, lines - 1))), col=col, M=M)


def desk(p, m, x, y, w, d=1.0, h=1.0, col=WHITE):
    p.box((w, d, .12), (x, y, h), col=col)
    for s in (-1, 1):
        m.box((.12, d * .85, h), (x + s * (w / 2 - .15), y, h / 2), col=GREY)


def crate(p, x, y, z, s, col):
    p.box((s, s, s * .8), (x, y, z + s * .4), col=col)
    for q in (-.3, .3):
        p.box((s * .1, s * 1.03, s * .83), (x + q * s, y, z + s * .4), col=mix(col, DARK, .35))


def plant(pl, q, h, c, n=5):
    q = V(q)
    pl.tube(q, q + V((0, 0, h)), .025, col=rgb('#2f8a3a'), n=4)
    for k in range(n):
        a = k * 1.9 + q.x * 3
        d = V((math.cos(a), math.sin(a), 0))
        e = V((-d.y, d.x, 0)) * h * .16
        z = q + V((0, 0, h * (.35 + k * .6 / n)))
        pl.quad([z, z + d * h * .22 + e, z + d * h * .5 + V((0, 0, h * .12)), z + d * h * .22 - e], c)


# ---- the shell: floor, ceiling, back wall with a wide window, frame around the front
def shell(window):
    p, m, g = MB(), MB(), MB()
    p.box((10, 5.4, .4), (0, 2.6, -.2), col=FLOOR)
    for i in range(10):                                              # floor plates
        p.box((.94, 1.9, .04), (-4.5 + i, 1.25, .01), col=mix(FLOOR, WHITE, .1 + .08 * (i % 2)))
    p.box((10, .12, .05), (0, 2.32, .02), col=YEL)
    p.box((10, 5.4, .3), (0, 2.6, 5.35), col=WALL2)
    if window:
        x0, x1, z0, z1 = -2.1, 2.1, 2.35, 4.25
        p.box((5 + x0, .3, 5.2), ((x0 - 5) / 2, 5.3, 2.6), col=WALL)
        p.box((5 - x1, .3, 5.2), ((x1 + 5) / 2, 5.3, 2.6), col=WALL)
        p.box((x1 - x0, .3, z0), (0, 5.3, z0 / 2), col=WALL)
        p.box((x1 - x0, .3, 5.2 - z1), (0, 5.3, (5.2 + z1) / 2), col=WALL)
        for z in (z0, z1):
            m.box((x1 - x0 + .3, .5, .16), (0, 5.2, z), col=GREY)
        for x in (x0, 0, x1):
            m.box((.16, .5, z1 - z0), (x, 5.2, (z0 + z1) / 2), col=GREY)
    else:
        p.box((10, .3, 5.2), (0, 5.3, 2.6), col=WALL)
    p.box((10, .08, .9), (0, 5.12, .45), col=TEAL)                   # coloured band and ribs
    p.box((10, .1, .1), (0, 5.12, .95), col=WHITE)
    for x in (-4.6, -2.45, 2.45, 4.6):
        m.box((.2, .22, 5.2), (x, 5.08, 2.6), col=WALL2)
    for y, z in ((4.7, 4.95), (4.4, 5.0)):
        m.tube((-5, y, z), (5, y, z), .09, col=COPPER if y > 4.5 else GREY, n=10)
    for x in (-2.5, 2.5):                                            # lamps
        m.box((2.2, .5, .1), (x, 1.9, 5.16), col=GREY)
        g.box((2.0, .36, .06), (x, 1.9, 5.09), col=rgb('#fff0d0'))
    for z, h in ((-.2, .42), (5.35, .32)):                           # orange edge towards you
        p.box((10, .16, h), (0, -.12, z), col=WHITE)
        p.box((10, .05, .1), (0, -.21, z), col=ORANGE)
    return dict(paint=p, metal=m, glow=g)


add('shell', **shell(True))
add('corridor', **shell(False))

# wall between two rooms, with a door; it stands at x = 0
p, m, g = MB(), MB(), MB()
p.box((.36, 2.3, 5.2), (0, 4.1, 2.6), col=WALL)
p.box((.36, 3.0, 1.9), (0, 1.4, 4.25), col=WALL)
p.box((.36, .16, 1.9), (0, -.12, 4.25), col=WHITE)
for y in (.02, 2.85):
    m.box((.5, .16, 3.3), (0, y, 1.65), col=GREY) if y > 1 else None
m.box((.5, 2.9, .16), (0, 1.4, 3.3), col=GREY)
g.box((.4, .06, .09), (0, -.2, 3.42), col=GREEN)
add('door', paint=p, metal=m, glow=g)

# closed outer wall, rounded like a hull, for x = 0 (the outside is +X)
p, m, g = MB(), MB(), MB()
p.box((.4, 5.4, 5.2), (0, 2.6, 2.6), col=WALL)
prof = [(-.42 + .0, 0)]
p.sheet(lambda u, v: (.2 + .85 * math.sin(math.pi * u) ** .6, -.2 + v * 5.6, -.4 + u * 5.9), 14, 2, lambda u, v, q: ORANGE if .44 < u < .56 else WHITE)
p.sheet(lambda u, v: (.2 + .85 * v * math.sin(math.pi * u) ** .6, -.2, -.4 + u * 5.9), 14, 3, lambda u, v, q: WHITE)
m.tube((-.25, .6, 1), (-.25, .6, 4.2), .06, col=GREY)
m.tube((-.25, 2.1, 1), (-.25, 2.1, 4.2), .06, col=GREY)
ring(m, T((-.22, 3.4, 2.6)) @ AX, .75, .08)
g.lathe([(.7, 0), (.01, .01)], T((-.23, 3.4, 2.6)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), rgb('#2a8aa0'), 24)
add('cap', paint=p, metal=m, glow=g)

# lift: rails at the back, and a platform that moves
m, g = MB(), MB()
for x in (-.75, .75):
    m.box((.14, .14, 11.2), (x, 2.45, 5.6), col=YEL)
for i in range(19):
    m.box((1.4, .06, .06), (0, 2.45, .5 + i * .58), col=GREY)
g.box((.5, .04, .16), (0, 2.38, 3.6), col=CYAN)
add('lift', metal=m, glow=g)
p, g = MB(), MB()
p.box((1.6, 1.9, .1), (0, 1.4, .06), col=YEL)
p.box((1.4, 1.7, .03), (0, 1.4, .12), col=DARK)
g.box((1.5, .04, .05), (0, .43, .07), col=CYAN)
add('liftdeck', paint=p, glow=g)

# --- dock: moon pool for the submarine, planning table with a small model of the base
p, m, g, gl = MB(), MB(), MB(), MB()
ring(m, T((-2.1, 3.2, .1)) @ Matrix.Diagonal((1.35, .72, 1, 1)), 1.9, .22, .16, YEL, 40)
g.lathe([(1.8, .06), (.01, .08)], T((-2.1, 3.2, 0)) @ Matrix.Diagonal((1.35, .72, 1, 1)), rgb('#1a90a8'), 40)
for x in (-4.4, .2):
    m.tube((x, 4.4, 0), (x, 4.4, 4.3), .12, col=GREY)
m.tube((-4.6, 4.4, 4.3), (.4, 4.4, 4.3), .13, col=YEL)
for x in (-2.8, -1.4):
    m.tube((x, 4.4, 4.3), (x, 3.6, 3.3), .03, col=DARK, n=6)
p.box((1.9, 1.1, .16), (2.55, 3.0, 1.0), col=WHITE)
m.lathe([(.55, 0), (.5, .1), (.28, .2), (.28, .9)], T((2.55, 3.0, 0)), GREY, 20)
g.box((1.6, .85, .03), (2.55, 3.0, 1.09), col=rgb('#1a6a80'))
for x, s in ((-.45, .16), (0, .26), (.42, .18)):
    g.ball(s, (2.55 + x, 3.0, 1.12), (1, 1, 1), CYAN, 12)
g.box((1.2, .04, .03), (2.55, 3.0, 1.2), col=CYAN)
for i in range(3):
    p.box((.62, .55, 1.9), (3.05 + i * .66, 4.75, .95), col=(TEAL, ORANGE, TEAL)[i])
    m.box((.06, .06, .3), (3.25 + i * .66, 4.44, 1.1), col=DARK)
add('in_dock', paint=p, metal=m, glow=g)

# --- workshop: bench with tools, motor on a stand, robot arm
p, m, g, w = MB(), MB(), MB(), MB()
w.box((4.2, 1.1, .16), (-1.8, 4.3, 1.1), col=WOODC)
for x in (-3.7, -1.8, .1):
    m.box((.14, 1, 1.05), (x, 4.3, .52), col=GREY)
p.box((3.8, .1, 1.5), (-1.8, 5.02, 2.5), col=rgb('#4a5a60'))
for i in range(8):
    x, L = -3.4 + i * .46, .5 + .25 * (i % 3)
    m.box((.07, .06, L), (x, 4.92, 2.95 - L / 2), col=rgb('#c8d0d2'))
    m.ball(.1, (x, 4.92, 2.95), (1, .5, 1), (RED, YEL, GREY)[i % 3], 10)
p.box((.8, .5, .45), (-3.1, 4.2, 1.42), col=RED)
m.box((.5, .06, .06), (-3.1, 4.2, 1.72), col=DARK)
m.box((.4, .35, .3), (-.4, 4.0, 1.35), col=TEAL)
m.tube((-.75, 4.0, 1.5), (-.05, 4.0, 1.5), .05, col=GREY)
m.lathe([(.5, -.8), (.62, -.7), (.62, .7), (.5, .8)], T((2.6, 3.4, 1.35)) @ AX, GREY, 26)
for i in range(6):
    ring(m, T((2.05 + i * .22, 3.4, 1.35)) @ AX, .64, .05, .05, DARK)
for s in (-1, 1):
    m.box((.12, .9, .9), (2.6 + s * .55, 3.4, .45), col=YEL)
for i in range(4):
    m.box((.1, .08, .8), (3.55, 3.4, 1.35), (i * math.pi / 4, 0, 0), STEEL if False else rgb('#c8d0d2'))
m.path([(4.2, 4.7, 5), (4.2, 4.5, 3.9), (3.4, 4.0, 3.4), (2.8, 3.5, 2.7)], .11, YEL, 10)
for q in ((4.2, 4.5, 3.9), (3.4, 4.0, 3.4), (2.8, 3.5, 2.7)):
    m.ball(.19, q, col=DARK, n=12)
m.cone(.02, .12, .3, (2.75, 3.45, 2.45), n=10, col=GREY)
g.ball(.07, (2.75, 3.45, 2.27), col=CYAN, n=8)
g.box((1.2, .1, .06), (-1.8, 4.6, 3.45), col=WARM)
add('in_workshop', paint=p, metal=m, glow=g, wood=w)

# --- storage: big shelves; the game puts your real materials on them
p, m, g = MB(), MB(), MB()
for x in (-4.1, -1.4, 1.4, 4.1):
    for y in (3.3, 4.8):
        m.box((.14, .14, 4.3), (x, y, 2.15), col=YEL)
for z in (.35, 2.25, 4.1):
    p.box((8.4, 1.7, .12), (0, 4.05, z), col=GREY)
for i, (x, c) in enumerate(((-3.4, TEAL), (-2.3, ORANGE), (-.4, YEL), (.6, TEAL), (2.2, ORANGE), (3.3, rgb('#4c7a4a')))):
    crate(p, x, 4.3, 4.16, .85, c)
for x in (-2.75, 0, 2.75):
    for z in (.35, 2.25):
        p.box((1.2, .05, .2), (x, 3.17, z), col=PAPER)
g.box((.3, .06, .1), (4.6, 5.0, 3), col=GREEN)
add('in_storage', paint=p, metal=m, glow=g)

# --- oxygen plant: three bubbling glass tanks with algae
p, m, g, gl, pl = MB(), MB(), MB(), MB(), MB()
for i, x in enumerate((-3.1, -.4, 2.3)):
    m.lathe([(1.05, 0), (1.1, .3), (1.0, .45)], T((x, 3.9, 0)), GREY, 28)
    m.lathe([(1.0, 3.75), (1.1, 3.9), (.9, 4.2), (.3, 4.35), (.3, 5.1)], T((x, 3.9, 0)), GREY, 28)
    gl.lathe([(.95, .45), (.95, 3.75)], T((x, 3.9, 0)), rgb('#a8ffe0'), 28)
    g.lathe([(.8, .47), (.01, .5)], T((x, 3.9, 0)), rgb('#3affa0'), 24)
    g.box((.08, .05, 3.2), (x, 4.75, 2.1), col=rgb('#8affc8'))
    for k in range(9):
        a = k * 2.4
        plant(pl, (x + .5 * math.cos(a), 3.9 + .5 * math.sin(a), .5), 1.3 + .8 * ((k * .37) % 1), mix(rgb('#2f8a3a'), rgb('#a8e85a'), (k * .29) % 1), 6)
    m.tube((x, 2.95, .3), (x, 2.6, .3), .1, col=COPPER, n=10)
    if i < 2:
        m.tube((x + 1, 3.9, 4.0), (x + 1.7, 3.9, 4.0), .12, col=COPPER, n=10)
        m.tube((x + 1, 3.6, .25), (x + 1.7, 3.6, .25), .12, col=COPPER, n=10)
ring(m, T((4.2, 4.7, 2.3)) @ AY, .42, .05, .05, RED)
m.box((.8, .05, .06), (4.2, 4.7, 2.3), col=RED)
m.box((.06, .05, .8), (4.2, 4.7, 2.3), col=RED)
screen(m, g, 4.15, 4.9, 3.4, .8, .6, GREEN, 0, 3)
add('in_oxygen', paint=p, metal=m, glow=g, glass=gl, plant=pl)

# --- generator: big turbine with glowing coils
p, m, g = MB(), MB(), MB()
M = T((-.9, 3.8, 1.9)) @ AX
p.lathe([(.4, -2.6), (1.0, -2.45), (1.25, -2.0), (1.25, 2.0), (1.0, 2.45), (.4, 2.6)], M, lambda q: YEL if abs(abs(q.x + .9) - 1.8) < .25 else rgb('#9aa4a6'), 36)
for x in (-1.1, -.55, 0, .55, 1.1):
    g.lathe([(1.26, -.1), (1.36, -.05), (1.36, .05), (1.26, .1)], T((-.9 + x, 3.8, 1.9)) @ AX, CYAN, 36)
    ring(m, T((-.62 + x, 3.8, 1.9)) @ AX, 1.29, .07, .06, DARK, 36)
for x in (-2.6, .8):
    m.box((.35, 2.0, .9), (x, 3.8, .45), col=GREY)
for i in range(3):
    m.path([(-2.2 + i * 1.2, 4.6, 2.9), (-2.2 + i * 1.2, 4.8, 3.9), (-1.9 + i * 1.2, 4.7, 5.1)], .13, COPPER, 10)
p.box((1.7, .9, 2.4), (3.5, 4.5, 1.2), col=TEAL)
screen(m, g, 3.5, 4.0, 1.8, 1.2, .6, CYAN, 0, 3, 5)
for i in range(6):
    g.ball(.06, (3.0 + i * .2, 4.03, 1.1), col=(GREEN, YEL, GREEN, RED, GREEN, CYAN)[i], n=8)
    m.box((.07, .12, .25), (3.0 + i * .2, 4.02, .75), (.4, 0, 0), DARK)
m.path([(2.7, 4.4, .3), (2.0, 3.6, .08), (1.4, 3.4, .1), (1.1, 3.6, .8)], .09, DARK, 8)
add('in_generator', paint=p, metal=m, glow=g)

# --- lab: long table with glassware, a creature in a tube, screens
p, m, g, gl = MB(), MB(), MB(), MB()
desk(p, m, -2.0, 3.9, 4.2, 1.2, 1.1)
r = random.Random(3)
for i, (x, c) in enumerate(((-3.7, GREEN), (-3.3, PINK), (-2.9, CYAN), (-1.0, YEL), (-.6, CYAN))):
    h = r.uniform(.3, .5)
    g.lathe([(.12, 1.18), (.15, 1.22), (.15, 1.18 + h * .6), (.01, 1.2 + h * .6)], T((x, 3.7, 0)), c, 14)
    gl.lathe([(.16, 1.17), (.17, 1.22), (.17, 1.2 + h * .7), (.07, 1.35 + h), (.07, 1.5 + h)], T((x, 3.7, 0)), WHITE, 14)
m.lathe([(.28, 1.17), (.26, 1.25), (.05, 1.27)], T((-2.0, 3.7, 0)), DARK, 16)              # microscope
m.path([(-2.0, 3.95, 1.25), (-2.0, 4.0, 1.7), (-2.0, 3.8, 1.95)], .07, WHITE, 8)
m.tube((-2.0, 3.62, 1.5), (-2.0, 3.85, 2.15), .08, col=DARK, n=10)
screen(m, g, -3.6, 5.0, 2.5, 1.5, .9, GREEN, 0, 5, 2)
screen(m, g, 3.9, 5.0, 3.4, 1.4, .9, CYAN, 0, 5, 4)
m.lathe([(.95, 0), (1.0, .3), (.9, .45)], T((2.6, 3.9, 0)), GREY, 28)
m.lathe([(.9, 3.5), (1.0, 3.65), (.8, 3.95), (.02, 4.0)], T((2.6, 3.9, 0)), GREY, 28)
gl.lathe([(.86, .45), (.86, 3.5)], T((2.6, 3.9, 0)), rgb('#8ae0ff'), 28)
g.lathe([(.7, .46), (.01, .5)], T((2.6, 3.9, 0)), CYAN, 24)
m.lathe([(.3, .65), (.32, .7), (.02, .74)], T((-1.4, 2.75, 0)), TEAL, 18)                    # stool
m.tube((-1.4, 2.75, 0), (-1.4, 2.75, .66), .05, col=GREY)
m.lathe([(.28, 0), (.26, .06), (.03, .08)], T((-1.4, 2.75, 0)), GREY, 16)
add('in_lab', paint=p, metal=m, glow=g, glass=gl)

# --- living quarters: bunk bed, sofa, lamp, pictures, rug
p, m, g, w = MB(), MB(), MB(), MB()
for z in (.55, 2.35):
    w.box((3.0, 1.5, .18), (-3.0, 4.2, z), col=WOODC)
    p.box((2.85, 1.35, .24), (-3.0, 4.2, z + .2), col=WHITE)
    p.box((1.9, 1.4, .1), (-2.5, 4.18, z + .34), col=TEAL if z < 1 else ORANGE)
    p.box((.6, .9, .2), (-4.05, 4.2, z + .4), (0, -.15, 0), PAPER)
for x in (-4.5, -1.5):
    for y in (3.5, 4.9):
        w.box((.14, .14, 3.4), (x, y, 1.7), col=WOODC)
for i in range(5):
    w.box((.5, .06, .06), (-1.15, 3.5, .5 + i * .5), col=WOODC)
w.box((.06, .1, 2.9), (-.9, 3.5, 1.45), col=WOODC)
p.box((2.5, 1.0, .45), (2.6, 4.2, .42), col=rgb('#a8432f'))
p.box((2.5, .35, .85), (2.6, 4.75, .95), (-.12, 0, 0), rgb('#a8432f'))
for x in (1.35, 3.85):
    p.box((.3, 1.05, .75), (x, 4.2, .5), col=rgb('#8a3526'))
for x, a, c in ((1.9, .2, YEL), (3.3, -.25, TEAL)):
    p.box((.5, .16, .5), (x, 4.42, .9), (-.3, a, 0), c)
p.lathe([(1.5, .035), (1.45, .06), (.01, .062)], T((2.6, 2.9, 0)) @ Matrix.Diagonal((1.1, .45, 1, 1)), lambda q: PAPER if .55 < ((q.x - 2.6) ** 2 / 1.21 + (q.y - 2.9) ** 2 / .2) ** .5 < .9 or ((q.x - 2.6) ** 2 / 1.21 + (q.y - 2.9) ** 2 / .2) < .1 else ORANGE, 40)
m.tube((4.5, 4.7, 0), (4.5, 4.7, 2.3), .04, col=DARK)
g.lathe([(.35, 2.2), (.18, 2.65), (.01, 2.66)], T((4.5, 4.7, 0)), WARM, 18)
for x, c, s in ((-.3, CYAN, 1), (3.6, YEL, 2)):
    w.box((.9, .06, .7), (x if s == 1 else 3.6, 5.05, 3.4 if s == 2 else 1.9), col=WOODC)
    p.box((.76, .04, .56), (x if s == 1 else 3.6, 5.0, 3.4 if s == 2 else 1.9), col=rgb('#1f6f8a') if s == 1 else rgb('#e8a040'))
w.lathe([(.35, .5), (.36, .56), (.01, .57)], T((.4, 3.9, 0)), WOODC, 18)
w.tube((.4, 3.9, 0), (.4, 3.9, .5), .05, col=WOODC)
p.lathe([(.08, .57), (.09, .76), (.07, .76), (.06, .6)], T((.4, 3.8, 0)), RED, 12)
add('in_quarters', paint=p, metal=m, glow=g, wood=w)

# --- greenhouse: planters on two levels under warm lamps, and a small tree
p, m, g, pl, w = MB(), MB(), MB(), MB(), MB()
r = random.Random(7)
for z, x0, x1, y in ((.75, -4.5, 1.6, 3.6), (2.6, -4.5, 1.6, 4.6)):
    w.box((x1 - x0, .9, .5), ((x0 + x1) / 2, y, z - .25), col=WOODC)
    p.box((x1 - x0 - .12, .78, .04), ((x0 + x1) / 2, y, z + .01), col=rgb('#3a2a1c'))
    n = 13
    for i in range(n):
        x = x0 + .3 + (x1 - x0 - .6) * i / (n - 1)
        h = r.uniform(.6, 1.05)
        plant(pl, (x, y + r.uniform(-.2, .2), z), h, mix(rgb('#3a9a44'), rgb('#b4e860'), r.random()), 6)
        if i % 2:
            p.ball(.1, (x + .12, y - .2, z + h * .6), col=(RED, ORANGE, YEL)[i % 3], n=10)
    for x in (x0 + .1, x1 - .1):
        m.box((.1, .7, z - .5), (x, y, (z - .5) / 2), col=GREY)
g.box((5.6, .12, .06), (-1.45, 4.3, 4.3), col=rgb('#ffd8a0'))
m.box((5.8, .3, .08), (-1.45, 4.3, 4.37), col=GREY)
w.lathe([(.75, 0), (.85, .7), (.75, .72), (.7, .6), (.01, .6)], T((3.4, 3.9, 0)), WOODC, 20)
w.path([(3.4, 3.9, .6), (3.45, 3.9, 1.4), (3.3, 3.9, 2.1), (3.4, 3.9, 2.8)], lambda t: .14 - .07 * t, rgb('#6a4a2c'), 8)
for i in range(70):
    z = 1 - 2 * (i + .5) / 70
    a = i * 2.4
    d = V((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z))
    q = V((3.4, 3.9, 3.05)) + V((d.x * 1.05, d.y * .9, d.z * .85)) * (.75 + .25 * ((i * .37) % 1))
    e = d.cross(V((0, 0, 1))).normalized() if abs(d.z) < .95 else V((1, 0, 0))
    f = d.cross(e)
    pl.quad([q - f * .3, q + e * .2, q + f * .3 + d * .1, q - e * .2], mix(rgb('#2f8a3a'), rgb('#9ad84a'), (d.z + 1) / 2))
for i in range(8):
    a = i * 2.4
    p.ball(.11, (3.4 + .85 * math.cos(a), 3.1, 3.0 + .6 * math.sin(a * 1.7)), col=ORANGE, n=10)
add('in_garden', paint=p, metal=m, glow=g, plant=pl, wood=w)


# --- drone bay: drones in their cradles and a launch hatch
def drone(p, m, g, M):
    p.ball(.42, scale=(1, .8, .7), col=YEL, n=16, M=M)
    g.ball(.16, (0, -.34, 0), col=CYAN, n=12, M=M)
    for s in (-1, 1):
        m.lathe([(.2, -.12), (.26, -.1), (.26, .1), (.2, .12)], M @ T((s * .52, .05, 0)), DARK, 14)
    m.tube(M @ V((0, 0, .3)), M @ V((0, .1, .55)), .025, col=GREY)


p, m, g = MB(), MB(), MB()
for z in (.5, 2.2):
    p.box((4.6, 1.4, .14), (-2.2, 4.2, z), col=GREY)
    for i in range(3):
        x = -3.7 + i * 1.5
        m.lathe([(.28, .07), (.42, .1), (.42, .2), (.28, .22)], T((x, 4.1, z)), DARK, 18)
        if z > 1 or i != 1:
            drone(p, m, g, T((x, 4.1, z + .62)))
        g.box((.5, .04, .06), (x, 3.49, z), col=GREEN if i != 1 or z > 1 else RED)
for x in (-4.45, .05):
    m.box((.14, 1.4, 3.5), (x, 4.2, 1.75), col=YEL)
ring(m, T((2.9, 4.95, 2.2)) @ AY, 1.45, .16, .14, YEL, 36)
m.lathe([(1.35, -.03), (.01, 0)], T((2.9, 5.0, 2.2)) @ AY, DARK, 36)
for i in range(6):
    m.box((.1, .08, 1.3), V((2.9, 4.9, 2.2)) + V((math.sin(i * math.pi / 3) * .68, 0, math.cos(i * math.pi / 3) * .68)), (0, i * math.pi / 3, 0), GREY)
m.box((1.4, 1.6, .1), (2.9, 4.1, .55), (.12, 0, 0), GREY)
g.ball(.1, (2.9, 4.7, 4.0), col=RED, n=10)
add('in_drones', paint=p, metal=m, glow=g)

# --- aquarium: a huge tank over the whole wall; the game adds the creatures
p, m, g, gl, s2, pl = MB(), MB(), MB(), MB(), MB(), MB()
p.box((9.0, 2.0, .9), (0, 4.0, .45), col=TEAL)
p.box((9.0, 2.0, .5), (0, 4.0, 4.75), col=TEAL)
p.box((8.8, .05, 3.6), (0, 4.98, 2.7), col=rgb('#0f5a74'))
gl.box((8.8, .06, 3.6), (0, 3.04, 2.7), col=rgb('#8ae0ff'))
g.box((8.4, .2, .06), (0, 3.6, 4.46), col=rgb('#c8f4ff'))
for x in (-4.45, 4.45):
    m.box((.16, 2.0, 3.7), (x, 4.0, 2.7), col=GREY)
p.box((8.8, 1.8, .12), (0, 4.0, .96), col=rgb('#d8c89a'))
for i in range(12):
    s2.ico(r.uniform(.25, .6), (r.uniform(-4, 4), r.uniform(3.8, 4.7), 1.05), 2, mix(rgb('#8a7a5a'), rgb('#c0a8a0'), r.random()), fn=rock_fn(i))
for i in range(22):
    plant(pl, (r.uniform(-4.2, 4.2), r.uniform(3.6, 4.7), 1.0), r.uniform(.6, 1.7), (rgb('#3aa05a'), rgb('#d05a7a'), rgb('#8a5ac8'))[i % 3], 6)
for x in (-2.6, 2.6):
    p.box((1.8, .5, .12), (x, 2.55, .5), col=WOODC)
    for s in (-.7, .7):
        m.box((.1, .4, .5), (x + s, 2.55, .25), col=GREY)
add('in_aquarium', paint=p, metal=m, glow=g, glass=gl, rock=s2, plant=pl)

# --- signal tower: radio room with a radar
p, m, g = MB(), MB(), MB()
p.box((3.6, 1.0, 1.0), (-2.4, 4.4, .5), col=TEAL)
p.box((3.6, .9, .12), (-2.4, 4.2, 1.06), (.25, 0, 0), WHITE)
for i in range(18):
    g.ball(.045, (-3.9 + (i % 9) * .37, 3.95 + .25 * (i // 9), 1.08 + .06 * (i // 9)), col=(GREEN, CYAN, YEL, RED)[i % 4], n=6)
for x, c, q in ((-3.7, GREEN, 1), (-2.4, CYAN, 2), (-1.1, YEL, 3)):
    screen(m, g, x, 4.85, 1.95 if x != -2.4 else 1.95, 1.05, .8, c, 0, 4, q)
p.lathe([(1.15, 0), (1.2, .2), (1.0, .8), (1.1, .95), (1.05, 1.0)], T((2.5, 3.8, 0)), WHITE, 32)
g.lathe([(1.0, .98), (.01, 1.0)], T((2.5, 3.8, 0)), rgb('#0a5a3a'), 32)
for q in (.35, .65, .95):
    g.lathe([(q - .015, 1.005), (q, 1.02), (q + .015, 1.005)], T((2.5, 3.8, 0)), GREEN, 32)
g.box((.98, .03, .02), (2.95, 3.95, 1.03), (0, 0, .35), GREEN)
m.tube((4.3, 4.6, 0), (4.3, 4.6, 5.2), .3, col=YEL, n=16)
for z in (1, 2.2, 3.4, 4.6):
    ring(m, T((4.3, 4.6, z)), .33, .06, .05, DARK, 18)
m.lathe([(.32, .7), (.34, .78), (.02, .8)], T((-2.4, 2.9, 0)), DARK, 18)
m.box((.6, .1, .7), (-2.4, 2.62, 1.2), col=DARK)
m.tube((-2.4, 2.9, 0), (-2.4, 2.9, .7), .06, col=GREY)
add('in_light', paint=p, metal=m, glow=g)

# --- reactor: glowing core behind a rail
p, m, g, gl = MB(), MB(), MB(), MB()
C = (-.6, 3.9, 0)
p.lathe([(1.7, 0), (1.75, .35), (1.4, .7), (.9, .85)], T(C), lambda q: YEL if .2 < q.z < .5 else WHITE, 36)
p.lathe([(.9, 4.3), (1.4, 4.45), (1.7, 4.8), (1.7, 5.2)], T(C), WHITE, 36)
g.lathe([(.35, .85), (.55, 1.5), (.62, 2.6), (.55, 3.7), (.35, 4.3)], T(C), PINK, 28)
gl.lathe([(.95, .85), (.98, 1.1), (.98, 4.1), (.95, 4.3)], T(C), rgb('#ffc0dc'), 32)
for z in (1.4, 2.6, 3.8):
    ring(m, T((C[0], C[1], z)), 1.0, .08, .07, GREY, 32)
for i in range(4):
    a = i * math.pi / 2 + .6
    m.path([(C[0] + 1.6 * math.cos(a), C[1] + 1.15 * math.sin(a), .6), (C[0] + 1.75 * math.cos(a), C[1] + 1.2 * math.sin(a), 2.6), (C[0] + 1.6 * math.cos(a), C[1] + 1.15 * math.sin(a), 4.6)], .12, GREY, 10)
for z in (.55, 1.05):
    m.tube((-3.1, 2.45, z), (1.9, 2.45, z), .05, col=YEL)
for x in (-3.1, -1.45, .2, 1.9):
    m.tube((x, 2.45, 0), (x, 2.45, 1.05), .05, col=YEL)
p.box((1.6, .8, 1.1), (3.6, 4.3, .55), col=TEAL)
screen(m, g, 3.6, 4.4, 1.9, 1.3, .9, PINK, 0, 4, 9)
for i in range(3):
    m.lathe([(.3, 0), (.32, .1), (.32, 1.2), (.2, 1.4), (.02, 1.42)], T((-4.3 + i * .05, 4.7 - i * .75, 0)), (YEL, GREY, YEL)[i], 16)
add('in_reactor', paint=p, metal=m, glow=g, glass=gl)

# --- command dome: captain's chair, globe, a wall of screens, gold everywhere
p, m, g, gl = MB(), MB(), MB(), MB()
p.lathe([(2.9, 0), (2.85, .16), (.01, .17)], T((0, 3.9, 0)) @ Matrix.Diagonal((1, .5, 1, 1)), WHITE, 40)
ring(p, T((0, 3.9, .1)) @ Matrix.Diagonal((1, .5, 1, 1)), 2.88, .09, .04, GOLD, 40)
p.lathe([(.7, .16), (.4, .3), (.35, .9), (.7, 1.0), (.72, 1.1), (.6, 1.12)], T((0, 3.9, 0)), WHITE, 28)
g.ball(.78, (0, 3.9, 2.0), col=rgb('#2a8ab8'), n=26)
for q in (.5, .8):
    g.lathe([(.8 * q ** .3 - .012, -.012), (.8 * q ** .3 + .02, 0), (.8 * q ** .3 - .012, .012)], T((0, 3.9, 2.0 + (.8 - q) * 1.4)), CYAN, 30)
ring(p, T((0, 3.9, 2.0)) @ Matrix.Rotation(.4, 4, 'Y'), 1.1, .03, .03, GOLD, 36)
for s in (-1, 1):
    p.box((2.0, .9, 1.0), (s * 3.6, 4.4, .5), (0, 0, s * -.25), WHITE)
    p.box((2.04, .95, .07), (s * 3.6, 4.4, 1.02), (0, 0, s * -.25), GOLD)
    screen(m, g, s * 3.6, 4.85, 2.0, 1.5, .95, (CYAN, YEL)[s > 0], 0, 5, 5 + s)
    screen(m, g, s * 3.6, 4.95, 3.4, 1.5, .95, (GREEN, CYAN)[s > 0], 0, 5, 8 + s)
    for i in range(5):
        g.ball(.05, (s * 3.6 - .5 + i * .25, 4.0, 1.09), col=(GREEN, YEL, CYAN, RED, GREEN)[i], n=6)
    m.box((.14, .2, 5.1), (s * 2.3, 5.0, 2.55), col=GOLD)
g.box((3.6, .08, .1), (0, 4.95, 4.7), col=WARM)
add('in_dome', paint=p, metal=m, glow=g, glass=gl)

# --- level lamp: one per level, on the back wall
m, g = MB(), MB()
ring(m, AY, .2, .05, .05, GREY, 18)
g.lathe([(.17, 0), (.01, .02)], AY, GOLD, 16)
add('levellamp', metal=m, glow=g)
done('rooms')
