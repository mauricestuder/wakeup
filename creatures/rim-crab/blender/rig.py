"""How the crab moves: one function gives the place of every bone for a state. Front is -Y, metres."""
import math
from mathutils import Matrix, Vector
from kit import T, R, V
LEGS = {'L1': 48, 'L2': 80, 'L3': 112, 'L4': 145, 'R1': -48, 'R2': -80, 'R3': -112, 'R4': -145}
HIP_R, HIP_Z, L0 = .142, .187, .045
KNEE, FOOT = (.331, .262), .404                      # knee (outward, up) and foot distance at rest
L1 = math.hypot(KNEE[0] - HIP_R - L0, KNEE[1] - HIP_Z); L2 = math.hypot(FOOT - KNEE[0], KNEE[1])
LIFT = V((.026, 0, -.044)), V((.100, 0, -.031))      # belly piston: on the coxa, on the femur
PUSH = V((.062, 0, .036)), V((-.040, 0, -.004))      # knee piston: on the femur, on the horn of the tibia
ARM, FORE = .085, .066
RIM = T(0, 0, .382) @ R(5, 'X')                      # the wheel leans 5 degrees forward, so its face is seen from the front


def out(deg):
    """frame that looks outward: X = away from the body, Z = up; 0 degrees = front, positive = the crab's left (+X)"""
    a = math.radians(deg); x = V((math.sin(a), -math.cos(a), 0)); z = V((0, 0, 1)); y = z.cross(x)
    return Matrix((x, y, z)).transposed().to_4x4()


def aim(a, b, y):
    x = (b - a).normalized(); y = (y - x * y.dot(x)).normalized(); z = x.cross(y)
    m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = a; return m


PARENT = {'root': None, 'body': 'root', 'head': 'body', 'armL': 'body', 'foreL': 'armL', 'bladeL': 'foreL', 'armR': 'body', 'foreR': 'armR', 'jawR': 'foreR', 'keyR': 'foreR'}
for n in LEGS: PARENT.update({f'coxa{n}': 'body', f'femur{n}': f'coxa{n}', f'tibia{n}': f'femur{n}', f'liftA{n}': f'coxa{n}', f'liftB{n}': f'femur{n}', f'pushA{n}': f'femur{n}', f'pushB{n}': f'tibia{n}'})


def foot_rest(n): return out(LEGS[n]) @ V((FOOT, 0, 0))


def frames(body=None, feet=None, head=(0, 0, 0), armL=(0, 0, 0), armR=(0, 0, 0), snipL=0, snipR=0, key=0):
    """body: matrix; feet: {leg: Vector}; head: yaw, pitch, roll; arms: yaw, pitch, elbow; everything in degrees"""
    B = body or Matrix(); F = {'root': Matrix(), 'body': B}
    F['head'] = B @ out(0) @ T(.200, 0, .206) @ R(head[0], 'Z') @ R(-head[1], 'Y') @ R(head[2], 'X')
    for s, k, a in (('L', 1, armL), ('R', -1, armR)):
        F['arm' + s] = B @ out(26 * k) @ T(.148, 0, .172) @ R(k * a[0], 'Z') @ R(-(18 + a[1]), 'Y')
        F['fore' + s] = F['arm' + s] @ T(ARM) @ R(18 + a[1], 'Y') @ R(k * (-24 + a[2]), 'Z') @ R(16, 'Y')
    F['bladeL'] = F['foreL'] @ T(FORE + .018 * 1.3, 0, .012 * 1.3) @ R(-10 - snipL, 'Y')
    F['jawR'] = F['foreR'] @ T(FORE + .050 * 1.3, 0, .004 * 1.3) @ R(-snipR, 'Z')
    F['keyR'] = F['foreR'] @ T(FORE + .078 * 1.3, .012 * 1.3, .006 * 1.3) @ R(key, 'Z')
    for n, deg in LEGS.items():
        hip = B @ out(deg) @ T(HIP_R, 0, HIP_Z); t = hip.inverted() @ (feet[n] if feet else foot_rest(n))
        c = hip @ R(math.degrees(math.atan2(t.y, t.x)), 'Z'); x, z = math.hypot(t.x, t.y) - L0, t.z; d = math.hypot(x, z)
        assert abs(L1 - L2) < d < L1 + L2, (n, d)
        a = math.atan2(z, x) + math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))
        b = math.atan2(z - L1 * math.sin(a), x - L1 * math.cos(a))
        f = c @ T(L0) @ R(-math.degrees(a), 'Y'); k = c @ T(L0 + L1 * math.cos(a), 0, L1 * math.sin(a)) @ R(-math.degrees(b), 'Y')
        F['coxa' + n], F['femur' + n], F['tibia' + n] = c, f, k; y = c.to_3x3() @ V((0, 1, 0))
        for name, p, q in (('lift', c @ LIFT[0], f @ LIFT[1]), ('push', f @ PUSH[0], k @ PUSH[1])):
            F[f'{name}A{n}'], F[f'{name}B{n}'] = aim(p, q, y), aim(q, p, y)
    return F


REST = frames()


# ---- the three clips, 30 pictures a second -------------------------------------------------
S = lambda t: math.sin(2 * math.pi * t)
def bump(t, a, b):
    """0 outside a..b, softly up to 1 in between"""
    if not a < t < b: return 0
    e = min((t - a), (b - t)) / min(.05, (b - a) / 2); e = min(e, 1); return e * e * (3 - 2 * e)


def idle(t):
    look = 26 * bump(t, .10, .36) - 30 * bump(t, .44, .72)
    b = T(.004 * S(t), 0, .005 * S(2 * t) - .012 * bump(t, .78, .94)) @ R(.7 * S(t + .2), 'Y') @ R(.6 * S(2 * t + .1), 'X') @ R(look * .1, 'Z')
    c = bump(t, .16, .34)
    return dict(body=b, head=(look, 5 * bump(t, .2, .3) - 9 * bump(t, .5, .68) - 5 * bump(t, .78, .94), 9 * bump(t, .52, .68)),
                armL=(5 * S(t), 5 * S(2 * t + .3) + 10 * bump(t, .48, .7), 8 * S(t + .3)), armR=(4 * S(t + .5), 5 * S(2 * t) + 12 * c, -8 * S(t)),
                snipL=22 * (bump(t, .5, .56) + bump(t, .57, .63) + bump(t, .8, .86)), snipR=16 * (bump(t, .2, .25) + bump(t, .26, .31)), key=360 * min(1, max(0, (t - .2) / .5)))


ORDER = {'L1': 0, 'R1': .5, 'L2': .46, 'R2': .96, 'L3': .92, 'R3': .42, 'L4': .38, 'R4': .88}   # neighbours step in turn, with a small ripple
def gait(t, way, stride, up, duty=.58, bob=.004):
    feet = {}
    for n, o in ORDER.items():
        p = (t + o) % 1
        if p < duty: s, z = .5 - p / duty, 0
        else: q = (p - duty) / (1 - duty); s, z = -.5 + q * q * (3 - 2 * q), up * math.sin(math.pi * q) ** .8
        feet[n] = foot_rest(n) + way * stride * s + V((0, 0, z))
    side = way.cross(V((0, 0, 1)))
    return dict(feet=feet, body=T(0, 0, .014 + bob * S(2 * t)) @ Matrix.Rotation(math.radians(1.6) * S(t), 4, way) @ Matrix.Rotation(math.radians(1) * S(2 * t + .2), 4, side))


def walk(t): return {**gait(t, V((0, -1, 0)), .095, .028), 'head': (3 * S(t), 2 * S(2 * t + .3), 0), 'armL': (3 * S(t), 4 * S(2 * t), 4 * S(t + .2)), 'armR': (3 * S(t + .5), 4 * S(2 * t + .2), 4 * S(t))}
def scuttle(t): return {**gait(t, V((1, 0, 0)), .075, .026, .56, .003), 'head': (12 + 2 * S(t), 2 * S(2 * t), 3 * S(t)), 'armL': (4, 10 + 5 * S(2 * t), 6), 'armR': (0, 10 + 5 * S(2 * t + .3), 0), 'snipL': 9, 'snipR': 7}
CLIPS = {'Idle': (idle, 210), 'Walk': (walk, 27), 'Scuttle': (scuttle, 18)}      # name: function, pictures in one round
