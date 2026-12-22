"""Ore veins in the cave walls (three stages: whole, cracked, almost gone) and the hammer of the submarine."""
from lib import *

reset(12)
n_out = 0


def add(name, ao=.8, **parts):
    global n_out
    objs = [b.obj(f'{name}_{m}', m, .02 if m in ('paint', 'metal') else 0) for m, b in parts.items()]
    finish(objs, ao=ao, strength=.8, ground=-.1, rays=24)
    group(name, objs, (n_out * 3, 0, 0))
    for o in objs:
        o.location = (0, 0, 0)
    n_out += 1


# material: rock colour, ore colours, shape of the ore, material of the ore
KINDS = {
    'copper': ('#4a5450', ('#ff8a4a', '#ff9d5c', '#4ad0a0'), 'lump', 'ore'),
    'quartz': ('#6a6e70', ('#a8c8d8', '#ffffff'), 'prism', 'crystal'),
    'sulphur': ('#5a5440', ('#f2d81c', '#c89a14'), 'facet', 'ore'),
    'glowcrystal': ('#3a3a4a', ('#0a8a9a', '#7affea'), 'prism', 'crystal'),
    'abyssore': ('#1c1826', ('#ff3a6a', '#ff6a90'), 'shard', 'crystal'),
}
for kn, (kind, (rock, cols, shape, om)) in enumerate(KINDS.items()):
    cols = [rgb(c) for c in cols]
    for stage in range(3):
        k = (1, .84, .62)[stage]
        b, g = MB(), MB()
        fn = rock_fn(kn * 3 + 2, 1.5)
        dome = lambda p: V((p.x, p.y, p.z * .62 if p.z > 0 else p.z * .3))
        b.ico(1, (0, 0, 0), 3, lambda q: mix(rgb(rock), rgb('#15181a'), .35 - q.z * .4), smooth=False, fn=lambda p: dome(fn(p)) * k * 1.1)
        for i in range(5):                                           # loose stones around it
            a = i * 1.3 + kn
            b.ico(.24 + .1 * (i % 3), (1.15 * k * math.cos(a), 1.0 * k * math.sin(a), -.02), 1, rgb(rock), smooth=False, fn=rock_fn(i + kn))
        n = (13, 9, 5)[stage]
        for i in range(n):
            z = 1 - (i + .5) / n * .82
            a = i * 2.4 + kn + stage
            d = V((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z))
            p = dome(fn(d)) * k * 1.05
            c = cols[i % len(cols)]
            up = (d + V((0, 0, .5))).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
            if shape == 'lump':
                g.ico(.23, p, 2, c, fn=rock_fn(i))
            elif shape == 'facet':
                g.ico(.25, p, 1, c, smooth=False, fn=rock_fn(i, 1.5))
            elif shape == 'shard':
                g.lathe([(.13, -.1), (.17, .1), (.01, .42)], Matrix.Translation(p) @ up, c, 4, smooth=False)
            else:
                L, w = .85 - .045 * i, .13
                g.lathe([(w * .8, -.1), (w, L * .68), (.01, L)], Matrix.Translation(p * .92) @ up,
                        lambda q, p=p, L=L: mix(cols[0], cols[1], (q - p).length / L), 6 if kind == 'quartz' else 5, smooth=False)
        for i in range((0, 7, 13)[stage]):                             # cracks
            a = i * 2.1 + 1
            t = .25 + .6 * ((i * .37) % 1)
            d = V((math.cos(a) * t, math.sin(a) * t, math.sqrt(1 - t * t)))
            e = V((math.cos(a + .5) * (t + .3), math.sin(a + .5) * (t + .3), max(.05, 1 - (t + .3) ** 2) ** .5)).normalized()
            b.tube(dome(fn(d)) * k * 1.11, dome(fn(e)) * k * 1.11, .035, .01, rgb('#050607'), 4)
        add(f'vein_{kind}{stage}', rock=b, **{om: g})

# --- hammer: rod of length 1 along X (the game stretches it) and the head
STEEL, DARK, YEL = rgb('#8d979c'), rgb('#22282c'), rgb('#f0a512')
m = MB()
m.tube((0, 0, 0), (1, 0, 0), .07, col=STEEL, n=12)
add('ham_rod', metal=m)
p, m = MB(), MB()
m.lathe([(.22, -.55), (.3, -.5), (.3, -.18), (.22, -.12), (.22, .12), (.3, .18), (.3, .5), (.22, .55), (.02, .56)], None, STEEL, 20)
m.lathe([(.02, -.56), (.22, -.55)], None, STEEL, 20)
for z in (-.34, .34):
    p.lathe([(.29, z - .06), (.325, z - .04), (.325, z + .04), (.29, z + .06)], None, YEL, 20)
m.tube((-.35, 0, 0), (0, 0, 0), .12, col=DARK, n=12)
add('ham_head', paint=p, metal=m)
done('ores')
