"""All parts of the rim crab, put into kit.MESH in the rest pose."""
import math
from kit import *
import rig
from rig import REST, RIM, LEGS, out, LIFT, PUSH, L1, L2
pi = math.pi
RED, CREAM, OCHRE, STEEL, IRON, ALLOY, CHROME, RUBBER, BRASS, WOOD, W_RED, W_OCHRE, W_BLACK, W_TEAL, LENS, DARKGLASS = 'red cream ochre steel iron alloy chrome rubber brass wood wire_red wire_ochre wire_black wire_teal lens darkglass'.split()


def rim():
    """a 16 inch, 6.5J alloy wheel: 444 mm over the flanges, 181 mm deep, five spokes, 5x100 bolts"""
    o = [(.222, .088), (.222, .081), (.2165, .077), (.2095, .0745), (.2045, .070), (.2025, .050), (.198, .044), (.182, .036), (.179, .031), (.179, .004), (.182, -.002), (.198, -.012), (.2025, -.018), (.2025, -.046), (.2045, -.070), (.2095, -.0745), (.2165, -.077), (.222, -.081), (.222, -.088)]
    i = [(.2165, -.0905), (.207, -.083), (.1975, -.068), (.196, -.018), (.192, -.010), (.175, -.001), (.172, .006), (.172, .028), (.175, .036), (.192, .046), (.196, .054), (.198, .072), (.206, .083), (.2165, .0905)]
    lathe('body', ALLOY, RIM, (o + i) if L['smooth_rim'] else [(.222, .083), (.2025, .050), (.180, .032), (.180, .002), (.2025, -.016), (.2035, -.050), (.222, -.0845), (.2165, -.0905), (.1965, -.066), (.196, -.018), (.173, 0), (.173, .034), (.198, .056), (.2165, .0905)], 80, loop=True)
    face = lathe_bm([(0, .056), (.036, .056), (.064, .0575), (.078, .064), (.1985, .0785), (.1985, .044), (.12, .031), (.078, .016), (.056, 0), (0, 0)], L['rim'])
    cuts = []; n = 5; step = 2 * pi / n
    half = lambda r: .0275 - .0065 * math.sin(pi * min(1, max(0, (r - .078) / .105)))      # spokes are slimmer in the middle
    for k in range(n):
        a0, a1 = k * step, (k + 1) * step; pts = []
        P = lambda r, a, q=0: (r * math.cos(a), r * math.sin(a), q)
        rs = [.082, .108, .135, .160, .184]
        pts += [P(r, a0 + math.asin(half(r) / r), .012 if r in (rs[0], rs[-1]) else 0) for r in rs]
        A, B = a0 + math.asin(half(.184) / .184), a1 - math.asin(half(.184) / .184)
        pts += [P(.184, A + (B - A) * t) for t in (.2, .35, .5, .65, .8)]
        pts += [P(r, a1 - math.asin(half(r) / r), .012 if r in (rs[0], rs[-1]) else 0) for r in rs[::-1]]
        cuts.append(prism_bm(rounded(pts, 5), .3))
        g = prism_bm(rounded([(-.042, -.011, .008), (.040, -.0075, .006), (.040, .0075, .006), (-.042, .011, .008)], 3), .02)     # a groove in each spoke
        g.transform(R(math.degrees(a0), 'Z') @ T(.132, 0, .0704 + .010 - .0055) @ R(-6.9, 'Y'))
        if L['smooth_rim']: cuts.append(g)
        h = prism_bm([(.0112 * math.cos(q * pi / 8), .0112 * math.sin(q * pi / 8)) for q in range(16)], .06); h.transform(R(math.degrees(a0 + step / 2), 'Z') @ T(.050, 0, .062))
        if L['smooth_rim']: cuts.append(h)
    c = prism_bm([(.027 * math.cos(q * pi / 16), .027 * math.sin(q * pi / 16)) for q in range(32)], .06); c.transform(T(0, 0, .070)); cuts.append(c)
    MESH.add(boolean(face, cuts, .0024), RIM, 'body', ALLOY)
    for k in range(n):                                              # wheel bolts, one is long lost
        if k != 3: cyl('body', STEEL, RIM @ R(math.degrees(k * step + step / 2), 'Z') @ T(.050, 0, .031), .0088, .021, 6, .0014)
    lathe('body', IRON, RIM, [(0, .061), (.012, .060), (.019, .055), (.021, .048), (.021, .038), (0, .038)], 20)       # grease cap
    cyl('body', RUBBER, RIM @ R(54, 'Z') @ T(.186, 0, .040) @ R(-28, 'Y'), .0045, .030, 8, .001); cyl('body', BRASS, RIM @ R(54, 'Z') @ T(.172, 0, .066) @ R(-28, 'Y'), .0036, .007, 8, .0006)
    for a in (118, 121.4, 124.8, 262, 265.4): box('body', STEEL, RIM @ R(a, 'Z') @ T(.1945, 0, -.045) @ R(1, 'Y'), (.004, .0095, .020), .001)      # balance weights


def body():
    cyl('body', STEEL, T(0, 0, .168) @ R(11.25, 'Z'), .122, .038, 16, .004)
    cyl('body', RED, T(0, 0, .168) @ R(22.5, 'Z') @ R(180, 'X'), .108, .021, 8, .004, .080)           # belly pan
    cyl('body', STEEL, T(.03, .02, .149) @ R(180, 'X'), .013, .006, 6, .001)
    for k in range(8): bolt('body', STEEL, R(k * 45, 'Z') @ T(.092, 0, .1575) @ R(180 - 38, 'Y'), .0055, .004)
    # an old ventilated brake disc carries the wheel
    for z in (.222, .238): lathe('body', IRON, T(0, 0, z), [(.146, 0), (.146, .0075), (.0745, .0075), (.0745, 0)], 48, loop=True)
    for k in range(24): box('body', IRON, R(k * 15, 'Z') @ T(.110, 0, .2335), (.062, .0045, .011), 0)
    lathe('body', IRON, T(0, 0, .206), [(.060, 0), (.060, .030), (.0765, .030), (.0765, .048), (.072, .053), (0, .053)], 32)
    lathe('body', STEEL, RIM, [(.052, -.125), (.052, -.060), (.043, -.050), (.043, -.012), (.056, -.006), (.056, .001), (0, .001)], 24)          # hub between disc and wheel
    for a in (64, -64, 128, -128, 180):                             # stays that hold the inner lip of the rim
        d = out(a); foot = d @ V((.112, 0, .207)); top = RIM @ R(a - 90, 'Z') @ V((.1935, 0, -.078))
        m = rig.aim(foot, top, d.to_3x3() @ V((0, 1, 0))); l = (top - foot).length
        loft('body', STEEL, m, [(-.006, .022, .012, 0, .003), (l * .5, .015, .009, 0, .002), (l + .002, .020, .010, 0, .002)], .001)
        box('body', STEEL, RIM @ R(a - 90, 'Z') @ T(.2005, 0, -.0905), (.030, .026, .006), .0015); bolt('body', CHROME, RIM @ R(a - 90, 'Z') @ T(.200, 0, -.0935) @ R(180, 'X'), .006, .005)
        box('body', STEEL, d @ T(.108, 0, .209), (.030, .028, .007), .0015); bolt('body', CHROME, d @ T(.099, 0, .2125), .005, .004)
    # power pack inside the hollow barrel
    box('body', OCHRE, RIM @ T(.098, .038, -.048) @ R(21, 'Z'), (.062, .104, .070), .005); box('body', STEEL, RIM @ T(.098, .038, -.048) @ R(21, 'Z'), (.066, .018, .073), .0015)
    for y, m in ((-.030, W_RED), (.034, W_BLACK)): cyl('body', m, RIM @ T(.098, .038, -.014) @ R(21, 'Z') @ T(.006, y, 0), .0075, .012, 10, .0015)
    lathe('body', CREAM, RIM @ T(-.106, .006, -.088), [(0, 0), (.026, 0), (.031, .006), (.031, .076), (.026, .086), (.012, .090), (0, .090)], 20)
    cyl('body', BRASS, RIM @ T(-.106, .006, .001), .009, .010, 8, .0015)
    for z in (-.070, -.022): cyl('body', STEEL, RIM @ T(-.106, .006, z), .0325, .007, 20, .001)
    m = RIM @ T(-.012, .112, -.054) @ R(-12, 'Z') @ ALONG_X                                                                                     # pump motor with ribs
    cyl('body', STEEL, m @ T(0, 0, -.044), .024, .088, 16, .003)
    for k in range(6): cyl('body', IRON, m @ T(0, 0, -.034 + k * .012), .030, .005, 16, .001)
    cyl('body', CHROME, m @ T(0, 0, .044), .010, .016, 10, .0015)
    box('body', STEEL, RIM @ T(.006, -.104, -.056), (.076, .046, .044), .004)                                                               # valve block
    for x in (-.022, 0, .022): cyl('body', BRASS, RIM @ T(.006 + x, -.104, -.035), .0065, .010, 6, .001)
    cyl('body', LENS, RIM @ T(.034, -.112, -.034), .0055, .008, 10, .0015)
    for n, a in LEGS.items():                                       # forks for the eight hips
        for z, h in ((.2155, .0075), (.1590, .0075)): loft('body', STEEL, out(a) @ T(0, 0, z), [(.078, .056, h, 0, .002), (.120, .054, h, 0, .002), (.150, .046, h, 0, .002), (.163, .028, h, 0, .002)], .0012)
        bolt('body', CHROME, out(a) @ T(.142, 0, .2192), .0085, .005); bolt('body', CHROME, out(a) @ T(.142, 0, .1553) @ R(180, 'X'), .0085, .005)
    for s in (1, -1): box('body', STEEL, out(26 * s) @ T(.122, 0, .172), (.040, .030, .024), .003); cyl('body', STEEL, out(26 * s) @ T(.148, 0, .156), .0145, .032, 12, .002)
    loft('body', STEEL, out(0) @ T(0, 0, .188), [(.105, .046, .030, 0, .004), (.160, .036, .024, .003, .004), (.196, .024, .020, .010, .004)], .0015)       # neck
    for y in (-.012, .012): bolt('body', CHROME, out(0) @ T(.126, y, .2025) @ R(-4, 'Y'), .004, .003)


def head():
    H = REST['head']; h = 'head'
    lathe(h, CHROME, H, [(0, .013), (.009, .011), (.0135, 0), (.009, -.011), (0, -.013)], 14)
    for y in (-.0165, .0165): loft(h, STEEL, H @ T(-.004, y, 0), [(-.008, .005, .018, 0, .001), (.012, .005, .022, .004, .001), (.038, .005, .030, .016, .001)], .0008)
    cyl(h, CHROME, H @ T(0, -.021, 0) @ ALONG_Y, .005, .042, 8, .001)
    C = H @ T(.026, 0, .030) @ R(3, 'Y')                            # camera housing, 9 cm wide
    loft(h, CREAM, C, [(0, .066, .046, 0, .008), (.012, .084, .060, 0, .009), (.060, .092, .066, 0, .010), (.066, .092, .066, 0, .010)], .002)
    loft(h, STEEL, C, [(.062, .084, .058, 0, .008), (.074, .084, .058, 0, .008)], .0015)
    loft(h, OCHRE, C @ T(0, 0, .0355), [(.006, .058, .005, 0, .001), (.062, .078, .005, .001, .001), (.094, .072, .004, -.002, .001)], .001)             # rain hood
    for s in (1, -1):
        box(h, OCHRE, C @ T(.078, s * .0375, .027), (.030, .0035, .016), .001); bolt(h, STEEL, C @ T(.036, s * .0455, .002) @ R(-90 * s, 'X'), .0095, .005)
        for x in (.017, .055): bolt(h, STEEL, C @ T(x, s * (.042 if x < .03 else .0455), -.018) @ R(-90 * s, 'X'), .0032, .002)
    cyl(h, RUBBER, C @ T(.020, .0145, .036), .0125, .008, 12, .002)
    L = C @ T(.070, -.0125, -.001) @ ALONG_X                        # large amber lens, off the middle: an instrument, not a face
    lathe(h, STEEL, L, [(.0265, 0), (.0265, .012), (.0245, .020), (.0215, .020), (.0205, .010), (.0205, 0)], 28, loop=True)
    lathe(h, IRON, L, [(.0225, .004), (.0225, .009), (.0165, .009), (.0165, .004)], 28, loop=True)
    lathe(h, LENS, L, [(.0172, .005), (.0172, .0095), (.0140, .0125), (.0085, .0148), (0, .0158), (0, .005)], 24)
    S2 = C @ T(.070, .027, .009) @ ALONG_X; lathe(h, STEEL, S2, [(.0115, 0), (.0115, .010), (.0085, .010), (.0085, 0)], 18, loop=True); lathe(h, DARKGLASS, S2, [(.009, .003), (.009, .006), (.005, .0085), (0, .0092), (0, .003)], 14)
    for k in range(3): box(h, IRON, C @ T(.0745, .027, -.0085 - k * .0055), (.003, .018, .0026), .0005)
    cyl(h, RUBBER, C @ T(.004, .014, .010) @ R(180, 'Z') @ ALONG_X, .008, .012, 10, .0015); cyl(h, RUBBER, C @ T(.004, -.014, .010) @ R(180, 'Z') @ ALONG_X, .006, .012, 10, .0015)


PLATE = {'L1': (RED, RED), 'L2': (RED, OCHRE), 'L3': (CREAM, RED), 'L4': (RED, RED), 'R1': (RED, RED), 'R2': (CREAM, RED), 'R3': (RED, RED), 'R4': (OCHRE, RED)}      # thigh, shin: spare parts from different cars


def piston(n, name, p, q, r):
    a, b = f'{name}A{n}', f'{name}B{n}'; A, B = REST[a], REST[b]; l = (B.translation - A.translation).length
    lathe(a, STEEL, A @ ALONG_X, [(r, .006), (r * 1.1, l * .57)] if not L['smooth_rim'] else [(0, .004), (r * .8, .004), (r, .008), (r, l * .56), (r * 1.18, l * .565), (r * 1.18, l * .565 + .008), (r * .7, l * .565 + .011), (0, l * .565 + .011)], 14)
    cyl(b, CHROME, B @ ALONG_X @ T(0, 0, .002), r * .55, l * .72, 10, 0)
    for bone, M, w in ((a, A, r * 2.0), (b, B, r * 1.7)): cyl(bone, IRON, M @ T(0, -w / 2, 0) @ ALONG_Y, r * .95, w, 12, .0012)
    cyl(a, BRASS, A @ T(.018, 0, 0) @ R(180 if name == 'lift' else 0, 'X') @ T(0, 0, r * .8), .0035, .007, 6, .0006)


def leg(n):
    c, f, t = (REST[k + n] for k in ('coxa', 'femur', 'tibia')); C, F, B = 'coxa' + n, 'femur' + n, 'tibia' + n; thigh, shin = PLATE[n]
    # hip: turns between the forks of the body and holds the thigh in two cheeks
    cyl(C, STEEL, c @ T(0, 0, -.0235), .0245, .047, 18, .002)
    loft(C, STEEL, c, [(.008, .046, .036, 0, .005), (.024, .050, .036, 0, .005)], .0015)
    for s in (1, -1):
        prism(C, STEEL, c @ T(0, s * .0275, 0) @ R(90, 'X'), rounded([(.010, -.020, .003), (.022, -.052, .008), (.038, -.050, .008), (.064, -.010, .010), (.064, .014, .012), (.036, .021, .010), (.010, .018, .003)], 3), .0075, .0012)
        bolt(C, CHROME, c @ T(rig.L0, s * .031, 0) @ R(-90 * s, 'X'), .0095, .006)
    cyl(C, CHROME, c @ LIFT_M @ T(0, -.026, 0) @ ALONG_Y, .0048, .052, 8, 0)
    # thigh
    cyl(F, STEEL, f @ T(0, -.0225, 0) @ ALONG_Y, .0205, .045, 16, .002)
    loft(F, STEEL, f, [(.004, .040, .032, 0, .005), (.040, .044, .044, 0, .007), (.110, .046, .046, 0, .007), (L1 - .018, .036, .034, 0, .005)], .0018)
    for s in (1, -1):
        loft(F, thigh, f @ T(0, s * .0245, -.001), [(.030, .007, .024, 0, .001), (.042, .009, .040, 0, .001), (.108, .010, .043, 0, .001), (.126, .007, .028, 0, .001)], .0015)
        for x in (.046, .106): bolt(F, STEEL, f @ T(x, s * .029, 0) @ R(-90 * s, 'X'), .0042, .003)
        for lx, lz in ((PUSH[0].x, PUSH[0].z), (LIFT[1].x, LIFT[1].z)): box(F, STEEL, f @ T(lx, s * .0125, lz * .82), (.020, .005, .024), .0015)
    for P in (PUSH[0], LIFT[1]): cyl(F, CHROME, f @ T(*P) @ T(0, -.017, 0) @ ALONG_Y, .0042, .034, 8, 0)
    for s in (1, -1): loft(F, STEEL, f @ T(0, s * .0265, 0), [(L1 - .046, .008, .030, 0, .001), (L1 - .010, .008, .038, 0, .002), (L1 + .014, .008, .030, 0, .004)], .0015); bolt(F, CHROME, f @ T(L1, s * .0305, 0) @ R(-90 * s, 'X'), .0105, .006)
    # shin: a thick pillar that narrows to a blunt foot, like the legs of the big walkers
    cyl(B, IRON, t @ T(0, -.022, 0) @ ALONG_Y, .0215, .044, 18, .002)
    for s in (1, -1): prism(B, STEEL, t @ T(0, s * .0125, 0) @ R(90, 'X'), rounded([(.010, -.014, 0), (.010, .014, 0), (-.018, .012, .004), (-.047, .005, .006), (-.047, -.012, .006), (-.018, -.015, .004)], 3), .006, .001)
    cyl(B, CHROME, t @ T(*PUSH[1]) @ T(0, -.018, 0) @ ALONG_Y, .0042, .036, 8, 0)
    e = L2 - .034
    loft(B, STEEL, t, [(.012, .040, .034, 0, .006), (.045, .050, .046, 0, .009), (.100, .050, .048, 0, .009), (.180, .038, .036, 0, .007), (e, .031, .030, 0, .006)], .0018)
    armour(B, shin, t @ T(0, 0, .010), [(.020, .046, -.014, .000, .017, .020), (.044, .070, -.020, .004, .029, .026), (.104, .070, -.020, .003, .029, .026), (.134, .058, -.017, .000, .024, .021)], tip=.006)       # shin: painted upper plate
    armour(B, IRON, t @ T(0, 0, .009), [(.128, .052, -.016, .000, .021, .018), (.176, .044, -.014, -.002, .016, .015), (.196, .037, -.012, -.003, .012, .012)])                                   # rusty lower plate under it
    for s in (1, -1):
        for x, y in ((.056, .0350), (.098, .0350)): bolt(B, STEEL, t @ T(x, s * y, .004) @ R(-90 * s, 'X'), .0045, .0035)
    loft(B, STEEL, t @ T(0, 0, -.002), [(e - .046, .044, .043, 0, .008), (e - .034, .044, .043, 0, .008)], .0015)
    w = c.to_3x3().to_4x4(); w.translation = V(foot_floor(n))       # the foot stands flat on the ground
    lathe(B, RUBBER, w, [(0, 0), (.026, 0), (.029, .004), (.028, .012), (.024, .015), (0, .015)], 14); lathe(B, IRON, w, [(0, .013), (.024, .013), (.0225, .024), (.0165, .040), (0, .044)], 14)
    piston(n, 'lift', *LIFT, .0115); piston(n, 'push', *PUSH, .0095)
    # hydraulic hose from the body over hip and knee
    s = 1 if LEGS[n] > 0 else -1; s = -s
    tube(RUBBER, [(c @ V((-.055, s * .020, .010)), 'body'), (c @ V((-.026, s * .035, .012)), 'body'), (c @ V((.016, s * .042, .020)), C), (f @ V((.030, s * .039, .020)), F), (f @ V((.085, s * .036, .014)), F), (f @ V((L1 - .02, s * .042, .012)), F), (t @ V((.020, s * .043, -.012)), B), (t @ V((.056, s * .036, -.016)), B), (t @ V((.075, s * .022, -.018)), B)], .0042, 7, .014)
    box(F, STEEL, f @ T(.074, s * .033, .0155), (.010, .012, .012), .0015)


def foot_floor(n): return rig.foot_rest(n)
LIFT_M = T(*LIFT[0])


BIG = Matrix.Scale(1.3, 4)


def arms():
    for s, k in (('L', 1), ('R', -1)):
        a, b = 'arm' + s, 'fore' + s; A, B = REST[a], REST[b]
        cyl(a, IRON, A @ T(0, -.015, 0) @ ALONG_Y, .0125, .030, 12, .0015)
        loft(a, STEEL, A, [(.006, .018, .018, 0, .003), (.030, .024, .024, 0, .004), (.062, .022, .022, 0, .004), (rig.ARM - .008, .018, .016, 0, .003)], .0012)
        loft(a, RED if k > 0 else CREAM, A @ T(0, 0, .0115), [(.018, .020, .006, 0, .001), (.066, .020, .006, 0, .001)], .001); bolt(a, STEEL, A @ T(.042, 0, .014), .004, .003)
        cyl(b, STEEL, B @ T(0, 0, -.0145), .0130, .029, 14, .002); bolt(b, CHROME, B @ T(0, 0, .0145), .007, .004)
        loft(b, STEEL, B, [(.006, .018, .016, 0, .003), (.034, .017, .015, 0, .003), (rig.FORE - .004, .021, .018, 0, .003)], .0012)
        for x in (.046, .058): lathe(b, STEEL, B @ T(x) @ ALONG_X, [(.0150, 0), (.0150, .006), (.0120, .006), (.0120, 0)], 14, loop=True); bolt(b, CHROME, B @ T(x + .003, 0, .0145), .0035, .006)       # hose clamps hold the tool
    # left: an old lever can opener. Fixed bottle hook below, claw blade above
    B = REST['foreL'] @ T(rig.FORE) @ BIG
    prism('foreL', WOOD, B @ T(-.004, 0, -.003) @ R(90, 'X'), rounded([(-.036, -.009, .004), (.030, -.011, .005), (.034, .002, .004), (-.036, .007, .004)], 3), .016, .003)
    prism('foreL', CHROME, B @ T(0, 0, -.006) @ R(90, 'X'), rounded([(.010, -.008, 0), (.052, -.014, .004), (.085, -.010, .008), (.092, .006, .006), (.084, .011, .003), (.080, .001, .004), (.064, -.003, .004), (.058, .005, .003), (.046, .004, .003), (.010, .005, 0)], 3), .005, .0009)
    M = REST['bladeL'] @ BIG; b = 'bladeL'
    prism(b, IRON, M @ R(90, 'X') @ T(0, 0, -.0065), rounded([(-.018, -.007, .004), (.012, -.008, .004), (.034, -.001, .006), (.050, .000, .005), (.056, -.022, .001), (.073, -.004, .012), (.068, .017, .014), (.036, .020, .012), (.004, .010, .006), (-.018, .008, .005)], 4), .0045, .0009)
    cyl('foreL', CHROME, M @ T(0, -.011, 0) @ ALONG_Y, .0055, .024, 10, .001); prism('foreL', STEEL, M @ R(90, 'X') @ T(0, 0, .0045), rounded([(-.010, -.020, .002), (.012, -.020, .002), (.008, .008, .006), (-.008, .008, .006)], 3), .004, .0007)
    # right: a butterfly can opener with toothed wheel, cutting disc and wing key
    B = REST['foreR'] @ T(rig.FORE) @ BIG; J = REST['jawR'] @ BIG; K = REST['keyR'] @ BIG
    prism('foreR', CHROME, B @ T(0, 0, .0005), rounded([(-.028, .003, .003), (.030, .004, .006), (.056, .002, .010), (.092, .004, .008), (.092, .020, .008), (.060, .017, .010), (.030, .014, .006), (-.028, .012, .003)], 3), .005, .0009)
    prism('jawR', CHROME, J @ T(0, 0, .0025), rounded([(-.050, -.029, .004), (-.012, -.012, .010), (.012, -.008, .006), (.036, -.017, .007), (.036, .000, .006), (.010, .007, .006), (-.010, .003, .010), (-.054, -.019, .004)], 3), .005, .0009)
    cyl('foreR', STEEL, J @ T(0, 0, -.009), .0075, .019, 12, .0015)
    cyl('jawR', STEEL, J @ T(.026, -.009, -.013), .0125, .0022, 20, .0009); cyl('jawR', STEEL, J @ T(.026, -.009, -.013), .004, .022, 8, .001)
    prism('keyR', IRON, K @ T(0, 0, -.013), [((.0125 if q % 2 else .0095) * math.cos(q * pi / 12), (.0125 if q % 2 else .0095) * math.sin(q * pi / 12)) for q in range(24)], .006, 0)
    cyl('keyR', CHROME, K @ T(0, 0, -.012), .0042, .034, 10, .001)
    for s in (1, -1): prism('keyR', CHROME, K @ T(0, 0, .022) @ R(90, 'X'), [(s * x, z) for x, z in rounded([(0, -.004, 0), (.010, -.006, .004), (.027, -.004, .009), (.030, .014, .009), (.016, .015, .007), (.006, .004, .004), (0, .005, 0)], 3)], .0042, .0008)


def wires():
    r = lambda x, y, z: RIM @ V((x, y, z)); H = REST['head'] @ T(.026, 0, .030); b, h = 'body', 'head'
    # out through a wheel window, clipped to the lip, down to the camera
    for m, dx, d in ((W_RED, .000, .0034), (W_BLACK, .0085, .0040)):
        tube(m, [(r(.004 + dx, -.100, -.030), b), (r(.012 + dx, -.112, .025), b), (r(.020 + dx, -.142, .074), b), (r(.020 + dx, -.186, .092), b), (r(.017 + dx, -.219, .0955), b), (r(.013 + dx, -.236, .070), b), (r(.010 + dx, -.238, .020), b), (H @ V((.018, .010 + dx, .066)), h), (H @ V((.020, .010 + dx, .038)), h)], d, 7, .013)
    box(b, STEEL, r(.021, -.2175, .0975) and RIM @ T(.021, -.2170, .0965), (.028, .013, .0035), .001); bolt(b, CHROME, RIM @ T(.0335, -.217, .097), .003, .003)
    tube(W_OCHRE, [(r(-.030, -.115, -.060), b), (V((-.040, -.165, .232)), b), (V((-.036, -.205, .222)), b), (H @ V((-.020, -.018, -.006)), h), (H @ V((-.004, -.014, .010)), h)], .003, 6)
    # inside the barrel
    tube(W_RED, [(r(.112, .012, -.004), b), (r(.100, -.030, .010), b), (r(.060, -.080, -.010), b), (r(.030, -.100, -.036), b)], .0036, 6)
    tube(W_BLACK, [(r(.090, .072, -.004), b), (r(.060, .110, .006), b), (r(.020, .118, -.018), b)], .0036, 6)
    tube(W_TEAL, [(r(-.106, .006, .008), b), (r(-.096, -.040, .016), b), (r(-.050, -.090, -.010), b), (r(-.016, -.104, -.028), b)], .0045, 7)
    tube(W_OCHRE, [(r(-.050, .110, -.030), b), (r(-.086, .090, .004), b), (r(-.128, .060, -.010), b), (r(-.150, .040, -.060), b), (out(-96) @ V((.150, 0, .262)), b), (out(-96) @ V((.110, 0, .204)), b)], .003, 6)
    # two loose loops that hang below the rim, and the lines to the arms
    tube(W_TEAL, [(out(96) @ V((.112, 0, .203)), b), (out(94) @ V((.170, 0, .222)), b), (out(97) @ V((.196, 0, .262)), b), (r(.186, .020, -.040), b), (r(.140, .040, -.010), b)], .0035, 6)
    tube(W_RED, [(out(166) @ V((.110, 0, .200)), b), (out(170) @ V((.176, 0, .196)), b), (out(180) @ V((.206, 0, .222)), b), (out(190) @ V((.176, 0, .200)), b), (out(194) @ V((.110, 0, .200)), b)], .0032, 6)
    for s, k, m in (('L', 1, W_TEAL), ('R', -1, W_OCHRE)):
        A, B = REST['arm' + s], REST['fore' + s]
        tube(m, [(out(20 * k) @ V((.112, 0, .196)), b), (out(22 * k) @ V((.150, 0, .206)), b), (A @ V((.040, k * .015, .018)), 'arm' + s), (A @ V((.074, k * .020, .014)), 'arm' + s), (B @ V((.016, k * .018, .010)), 'fore' + s), (B @ V((.040, k * .010, .010)), 'fore' + s)], .0026, 6)


def green():
    """moss on the old wheel and on some knees, with a few hanging strands"""
    at = lambda a, r, z: RIM @ R(a, 'Z') @ V((r, 0, z))
    up = (0, 0, 1)
    moss('body', [(at(a, r, z), s, up) for a, r, z, s in ((28, .2115, .0885, .017), (35, .214, .089, .024), (43, .212, .089, .021), (51, .214, .088, .025), (59, .212, .089, .016), (66, .213, .0885, .010), (152, .213, .0885, .013), (160, .2125, .089, .018), (168, .213, .0885, .011))], 3)
    moss('body', [(at(a, r, z), s, RIM.to_3x3() @ R(a, 'Z').to_3x3() @ V((1, 0, .5))) for a, r, z, s in ((38, .221, .080, .014), (48, .221, .079, .017), (161, .221, .080, .012), (44, .211, -.066, .012))], 5)
    for i, (a, l, lean) in enumerate(((34, .085, .2), (41, .150, -.3), (47, .115, .1), (53, .165, .3), (157, .075, 0), (163, .120, .2))):
        top = at(a, .2265, .080); vine('body', [top, top + V((0, 0, -l * .5)) + out(0) @ V((0, lean * .01, 0)), top + V((0, 0, -l))], .019, 20 + i)
    for i, n in enumerate(('L2', 'R1', 'R3', 'L4', 'R4')):
        t = REST['tibia' + n]; back = t.to_3x3() @ V((-.3, 0, 1)); p = lambda x, y, z: t @ V((x, y, z))
        spots = [(p(.030, .010, .036), .013, back), (p(.044, -.010, .039), .015, back), (p(.056, .012, .038), .011, back)] + ([(p(.128, .016, .030), .012, back), (p(.131, -.008, .036), .011, back)] if i in (0, 3, 1) else [])
        moss('tibia' + n, spots, 40 + i)
        if i in (0, 2, 3): top = p(.050, .014, .046); vine('tibia' + n, [top, top + out(LEGS[n]) @ V((.012, 0, -.03)) - V((0, 0, 0)), top + out(LEGS[n]) @ V((.018, 0, -.068))], .015, 60 + i)


def far():
    """the whole crab in about 1,300 triangles, for the distance: only what makes its shape"""
    band = lambda mat, rows, n=16: MESH.add(skin_rings([[(r * math.cos(2 * pi * k / n), r * math.sin(2 * pi * k / n), z) for k in range(n)] for r, z in rows], cap=False), RIM, 'body', mat)       # open at both ends
    band(ALLOY, [(.222, -.0845), (.2035, -.045), (.2025, -.018), (.180, 0), (.182, .034), (.2025, .050), (.222, .081), (.2165, .0905), (.192, .074), (.184, .040)]); band(DARKGLASS, [(.186, .030), (.002, .030)])
    lathe('body', ALLOY, RIM, [(.078, .034), (.074, .064), (.018, .054), (0, .056)], 10)
    for k in range(5): loft('body', ALLOY, RIM @ R(72 * k, 'Z'), [(.070, .050, .022, .054, 0), (.192, .056, .022, .066, 0)])
    lathe('body', IRON, T(0, 0, .215), [(0, 0), (.146, .006), (.146, .030), (.05, .034), (.05, .11)], 10); cyl('body', STEEL, T(0, 0, .150), .150, .062, 8)
    loft('body', RUBBER, RIM @ T(.014, -.222, -.115), [(-.007, .010, .012, 0, 0), (.007, .010, .012, 0, 0)]); box('body', W_RED, RIM @ T(.014, -.229, -.008), (.013, .008, .190))
    H = REST['head'] @ T(.026, 0, .030); box('head', CREAM, H @ T(.034, 0, 0), (.074, .092, .066)); box('head', OCHRE, H @ T(.046, 0, .036), (.094, .080, .008)); cyl('head', LENS, H @ T(.071, -.0125, -.001) @ ALONG_X, .021, .008, 6)
    loft('body', STEEL, out(0) @ T(0, 0, .188), [(.105, .046, .030, 0, 0), (.200, .024, .020, .010, 0)])
    for s, tool in (('L', WOOD), ('R', CHROME)):
        A, B = REST['arm' + s], REST['fore' + s]; loft('arm' + s, STEEL, A, [(0, .024, .024, 0, 0), (rig.ARM, .024, .024, 0, 0)]); loft('fore' + s, STEEL, B, [(0, .022, .022, 0, 0), (rig.FORE, .022, .022, 0, 0)])
        loft('fore' + s, tool, B @ T(rig.FORE), [(0, .020, .022, 0, 0), (.110, .010, .026, 0, 0)])
    for n in LEGS:
        c, f, t = (REST[k + n] for k in ('coxa', 'femur', 'tibia')); thigh, shin = PLATE[n]
        loft('coxa' + n, STEEL, c, [(-.02, .050, .046, 0, 0), (.056, .056, .040, .002, 0)]); loft('femur' + n, STEEL, f, [(0, .046, .036, 0, 0), (.070, .048, .044, 0, 0), (L1 + .016, .054, .034, 0, 0)]); box('femur' + n, thigh, f @ T(.078, 0, -.001), (.084, .062, .036))
        armour('tibia' + n, shin, t @ T(0, 0, .010), [(.006, .046, -.020, .000, .015, .020), (.044, .070, -.032, .004, .029, .026), (.134, .058, -.028, .000, .024, .021)])
        armour('tibia' + n, IRON, t, [(.130, .050, -.018, .004, .028, .018), (L2 + .002, .034, -.017, .004, .017, .012)])
        w = c.to_3x3().to_4x4(); w.translation = V(foot_floor(n)); cyl('tibia' + n, IRON, w, .028, .030, 6, r2=.018)
        a, b = REST['liftA' + n], REST['liftB' + n]; l = (b.translation - a.translation).length; cyl('liftA' + n, STEEL, a @ ALONG_X, .011, l, 4)
    for a, r, s in ((40, .214, .036), (54, .214, .034), (160, .214, .030)): moss('body', [(RIM @ R(a, 'Z') @ V((r, 0, .089)), s, (0, 0, 1))], a)
    for a, l in ((36, .10), (44, .15), (53, .16), (160, .11)): vine('body', [RIM @ R(a, 'Z') @ V((.2265, 0, .080)), RIM @ R(a, 'Z') @ V((.2265, 0, .080)) - V((0, 0, l))], .018, a)


def build(level='close'):
    """level: close, medium or far"""
    MESH.__init__(); L.update(getattr(Level, 'medium' if level == 'far' else level))
    if level == 'far': L.update(small=0, least=4, round=1, rim=16); far(); return
    rim(); body(); head(); arms(); wires()
    for n in LEGS: leg(n)
    green()
