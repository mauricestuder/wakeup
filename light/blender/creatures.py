"""The Listener and the Tall One. Every limb is its own object, js/creatures.js moves them. They look towards +Y."""
from lib import *

reset(6)
PALE = grain('#8f948c', '#5e655f', 2.2)
RAG = grain('#4c565a', '#2f3638', 2.5)

# ---- Listener: bent, long arms, a fisherman's cap, no eyes, large ears
P, at = {}, {}
s, c = MB(), MB()
s.path([(0, -.12, 1.0), (0, -.02, 1.25), (0, .1, 1.45), (0, .3, 1.55)], lambda t: .15 + .08 * math.sin(t * 3), PALE, 12)
c.sheet(lambda u, v: ((.21 + .05 * v) * math.cos(u * 6.2832) * (1 + .1 * math.sin(u * 25) * v), (.18 + .05 * v) * math.sin(u * 6.2832) + .12 - .28 * v, 1.5 - .75 * v + .06 * math.sin(u * 19) * v), 26, 8, lambda u, v, p: RAG(p)[:3] + (.12 * v * v,))
P['l_body'], at['l_body'] = {'skin': s, 'cloth': c}, (0, -.1, 1.0)
s, c = MB(), MB()
s.ball(.15, (0, .42, 1.56), (.88, 1.1, 1.15), PALE, 18)
for k in (-1, 1):
    s.sheet(lambda u, v: (k * (.12 + .17 * math.sin(v * 2.2)), .4 - .1 * v + .09 * (u - .5) * math.sin(v * 3 + .1), 1.55 + .2 * (u - .5) * math.sin(.3 + v * 2.6) + .1 * v), 6, 8, lambda u, v, p: mix(PALE(p), rgb('#8a5f55'), .5 - abs(u - .5)))
    s.ball(.04, (k * .06, .555, 1.6), (1, .5, .8), rgb('#747a72'), 8)
c.ball(.028, (0, .575, 1.46), (1.7, .5, .7), rgb('#1a1717'), 8)
c.lathe([(.001, .14), (.12, .13), (.165, .04), (.17, 0), (.15, -.01)], Matrix.Translation((0, .39, 1.64)) @ Euler((-.12, 0, 0)).to_matrix().to_4x4(), rgb('#2c3a46'), 18)
c.sheet(lambda u, v: ((-.13 + .26 * u), .52 + .12 * v * math.sin(math.pi * u) ** .6, 1.645 - .03 * v), 8, 3, rgb('#1c242c'))
P['l_head'], at['l_head'] = {'skin': s, 'cloth': c}, (0, .3, 1.55)
for k, n in ((1, 'R'), (-1, 'L')):
    s = MB()
    s.path([(k * .2, .1, 1.42), (k * .31, .16, 1.1), (k * .33, .25, .82)], lambda t: .055 - .012 * t, PALE, 8)
    P['l_arm' + n], at['l_arm' + n] = {'skin': s}, (k * .2, .1, 1.42)
    s = MB()
    s.path([(k * .33, .25, .82), (k * .33, .42, .5), (k * .32, .5, .34)], lambda t: .045 - .01 * t, PALE, 8)
    for i in range(4):
        x = k * .32 + (i - 1.5) * .032
        s.path([(x, .5, .36), (x * 1.04, .55, .24), (x * 1.05, .53, .1)], lambda t: .014 - .008 * t, rgb('#5a5f58'), 5)
    P['l_fore' + n], at['l_fore' + n] = {'skin': s}, (k * .33, .25, .82)
    s, c = MB(), MB()
    s.path([(k * .1, -.12, 1.0), (k * .13, .05, .56)], lambda t: .08 - .02 * t, PALE, 8)
    c.path([(k * .1, -.12, 1.03), (k * .12, -.03, .75), (k * .13, .03, .62)], lambda t: .1 - .012 * t, RAG, 10)
    P['l_leg' + n], at['l_leg' + n] = {'skin': s, 'cloth': c}, (k * .1, -.12, 1.0)
    s = MB()
    s.path([(k * .13, .05, .56), (k * .13, -.14, .1), (k * .13, -.1, .04), (k * .13, .12, .03)], lambda t: .05 - .012 * t, PALE, 8)
    P['l_shin' + n], at['l_shin' + n] = {'skin': s}, (k * .13, .05, .56)
limbs('listener', P, {'l_head': 'l_body', 'l_armR': 'l_body', 'l_armL': 'l_body', 'l_foreR': 'l_armR', 'l_foreL': 'l_armL', 'l_shinR': 'l_legR', 'l_shinL': 'l_legL'}, at)

# ---- the Tall One, 3.4 m, in the coat of a lighthouse keeper with two rows of buttons
P, at = {}, {}
DK, CT = grain('#23282a', '#14181a', 2), grain('#2d3840', '#1b2227', 1.4)
c, m = MB(), MB()
c.sheet(lambda u, v: ((.24 + .16 * v ** 1.5) * math.cos(u * 6.2832) * (1.15 - .2 * v) * (1 + .06 * math.sin(u * 31) * v), (.16 + .15 * v ** 1.5) * math.sin(u * 6.2832) * (1 + .06 * math.sin(u * 23) * v), 2.72 - 1.75 * v + .05 * math.sin(u * 17) * v ** 4), 34, 14, lambda u, v, p: CT(p)[:3] + (.16 * v ** 3,))
c.path([(-.3, 0, 2.62), (0, 0, 2.76), (.3, 0, 2.62)], .13, CT, 10)
c.path([(.16 * math.cos(a), .13 * math.sin(a), 2.78) for a in [i * .314 for i in range(21)]], .06, CT, 8)
for z in (2.45, 2.2, 1.95, 1.7):
    for x in (-.09, .09):
        m.ball(.024, (x, .185 + (2.6 - z) * .055, z), (1, .5, 1), rgb('#8a7038'), 8)
P['t_body'], at['t_body'] = {'cloth': c, 'metal': m}, (0, 0, 1.6)
s, g, c = MB(), MB(), MB()
s.ball(.15, (0, .04, 3.06), (.85, .95, 1.35), DK, 18)
s.tube((0, 0, 2.7), (0, .02, 2.95), .07, .06, DK, 10)
c.sheet(lambda u, v: ((.1 + .05 * u) * math.sin((v - .5) * 2.6) * (1 - .25 * u), .13 + .05 * math.cos((v - .5) * 2.6) * (1 - u * .5), 2.97 - .42 * u * (1 - 1.1 * abs(v - .5))), 6, 10, lambda u, v, p: grain('#5d625f', '#3a3f3f', 8)(p)[:3] + (.1 * u,))
for k in (-1, 1):
    g.ball(.017, (k * .05, .172, 3.12), col=rgb('#dff4ff'), n=8)
P['t_head'], at['t_head'] = {'skin': s, 'glow': g, 'cloth': c}, (0, 0, 2.72)
for k, n in ((1, 'R'), (-1, 'L')):
    c, s = MB(), MB()
    c.path([(k * .33, 0, 2.6), (k * .42, .02, 2.2), (k * .45, .03, 1.9)], lambda t: .09 - .015 * t, CT, 10)
    P['t_arm' + n], at['t_arm' + n] = {'cloth': c}, (k * .33, 0, 2.6)
    c = MB()
    c.path([(k * .45, .03, 1.9), (k * .46, .08, 1.45)], lambda t: .075 + .008 * t, CT, 10)
    s.path([(k * .46, .08, 1.5), (k * .46, .1, 1.25)], .038, DK, 8)
    for i in range(4):
        x = k * .46 + (i - 1.5) * .03
        s.path([(x, .1, 1.27), (x * 1.03, .13, 1.08), (x * 1.03, .12, .92)], lambda t: .014 - .007 * t, DK, 5)
    P['t_fore' + n], at['t_fore' + n] = {'cloth': c, 'skin': s}, (k * .45, .03, 1.9)
    s = MB()
    s.path([(k * .13, 0, 1.6), (k * .14, .05, .85), (k * .14, -.02, .1), (k * .14, .16, .05)], lambda t: .085 - .03 * t, DK, 9)
    P['t_leg' + n], at['t_leg' + n] = {'skin': s}, (k * .13, 0, 1.6)
limbs('tall', P, {'t_head': 't_body', 't_armR': 't_body', 't_armL': 't_body', 't_foreR': 't_armR', 't_foreL': 't_armL'}, at)
done('creatures')
