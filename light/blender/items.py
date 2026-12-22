"""Materials, papers, and the hand with the lantern."""
from lib import *

reset(4)
WOOD, ROPE = grain('#a88d68', '#6e5a42', 3, (1, 4, 4)), rgb('#c2a468')
IRON, RUST = grain('#565d5f', '#7c4a30', 4), grain('#a2572f', '#5e3a2a', 4)

b = MB()
for i, (x, z, r) in enumerate(((0, .07, .1), (.16, .07, -.2), (.08, .2, .35))):
    b.path([(-.42 * math.cos(r), x - .42 * math.sin(r), z), (0, x + .03, z + .02), (.4 * math.cos(r), x + .4 * math.sin(r), z)], lambda u: .075 - .02 * u, WOOD, 8)
add('wood', .3, wood=b)
b = MB()
b.cone(.2, .2, .07, (0, 0, .1), (.5, .2, 0), RUST, 10, smooth=False)
for i in range(8):
    a = i * math.pi / 4
    b.box((.08, .07, .07), V((0, 0, .1)) + Euler((.5, .2, 0)).to_matrix() @ V((.22 * math.cos(a), .22 * math.sin(a), 0)), (.5, .2, a), RUST)
b.box((.5, .08, .05), (.12, .16, .06), (0, .1, .6), IRON)
b.tube((-.3, -.1, .05), (.1, -.25, .1), .035, col=IRON, n=7)
add('scrap', .3, metal=b)
b, m = MB(), MB()
b.lathe([(.001, 0), (.15, 0), (.16, .03), (.16, .3), (.06, .38), (.05, .44), (.001, .44)], None, grain('#3f5e58', '#7a5a34', 4), 16)
m.path([(.13, 0, .3), (.2, 0, .4), (.1, 0, .47), (.03, 0, .44)], .014, IRON, 5)
m.lathe([(.163, .1), (.166, .12), (.163, .14)], None, rgb('#d3a54a'), 16)
add('oil', .3, paint=b, metal=m)
b = MB()
b.path([((.2 + .025 * math.sin(a * 1.7)) * math.cos(a * .42), (.2 + .025 * math.sin(a * 1.7)) * math.sin(a * .42), .04 + a * .0022) for a in range(75)], .034, lambda t, p: mix(ROPE, rgb('#7c6238'), .5 + .5 * math.sin(t * 420)), 6)
add('rope', .2, cloth=b)
b = MB()
b.sheet(lambda u, v: (-.16 + .32 * u, -.21 + .42 * v, .03 + .03 * math.sin(u * 4 + 1) + .02 * v), 6, 6, rgb('#e2d6b0'))
for i in range(6):
    b.box((.22 - .05 * (i % 3), .012, .004), (-.01 * (i % 3), .14 - i * .05, .065), (0, 0, .02), rgb('#4a4238'))
add('paper', 0, cloth=b)
b, f = MB(), rock_fn(7)
b.ico(.07, sub=2, col=rgb('#7b7c76'), fn=lambda p: f(p))
add('stone', 0, rock=b)

# the lantern, handle on top at (0, 0, 0). 'hand' is the arm that holds it
m, gl, g = MB(), MB(), MB()
BR = grain('#9a7434', '#5b4524', 9)
m.lathe([(.001, -.47), (.085, -.47), (.095, -.455), (.095, -.4), (.07, -.385), (.05, -.375)], None, BR, 18)
m.lathe([(.075, -.17), (.09, -.165), (.07, -.13), (.035, -.1), (.035, -.075), (.001, -.07)], None, BR, 18)
for i in range(4):
    a = i * math.pi / 2 + .78
    m.tube((.082 * math.cos(a), .082 * math.sin(a), -.395), (.082 * math.cos(a), .082 * math.sin(a), -.165), .006, col=BR, n=5)
for z in (-.33, -.24):
    m.path([(.084 * math.cos(i * .349), .084 * math.sin(i * .349), z) for i in range(19)], .0035, BR, 4)
m.path([(-.085, 0, -.165), (-.09, 0, -.08), (-.05, 0, -.012), (0, 0, 0), (.05, 0, -.012), (.09, 0, -.08), (.085, 0, -.165)], .006, BR, 6)
gl.lathe([(.055, -.385), (.07, -.33), (.07, -.24), (.05, -.175)], None, rgb('#fff0d0'), 16)
add('lantern', .12, strength=.5, ground=None, metal=m, glass=gl)
g.lathe([(.001, -.365), (.018, -.345), (.022, -.315), (.012, -.27), (.001, -.225)], None, lambda p: mix(rgb('#ff8a2a'), rgb('#fff0b8'), min(1, (p.z + .37) * 9)), 10)
add('flame', 0, glow=g)
c, s = MB(), MB()
SKIN, COAT = rgb('#c98f6c'), grain('#c89a2c', '#a07518', 5)
s.ball(.045, (.005, -.05, -.005), (1, 1.15, .75), SKIN, 14)
for i in range(4):
    x = -.036 + i * .024
    s.path([(x, -.035, .02), (x, .002, .027), (x, .022, .004), (x, .012, -.02), (x, -.012, -.022)], .0115, SKIN, 7)
s.path([(-.04, -.06, .0), (-.055, -.025, -.012), (-.03, .0, -.03)], .013, SKIN, 7)
s.tube((.004, -.08, -.01), (.01, -.14, -.025), .031, .034, SKIN, 12)
c.path([(.008, -.125, -.022), (.03, -.3, -.07), (.07, -.55, -.17)], lambda t: .05 + .028 * t + .004 * math.sin(t * 26), COAT, 16)
c.path([(.006, -.12, -.02), (.0095, -.14, -.026)], .056, rgb('#7c5a16'), 16)
add('hand', .1, strength=.4, ground=None, cloth=c, skin=s)
done('items')
