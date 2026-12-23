"""Pixel paintings for the outside of the wagons. Run it to write js/art.js: python3 art.py (and with a file name: python3 art.py all.png, also a picture of
all of them). They are no models, because js/paint.js puts every cell on whole pixels of the screen. A painting is a grid of letters, one letter is one colour, a space is bare wall."""
import math

INK = {'k': '#181425', 'w': '#ffffff', 'r': '#e43b44', 'o': '#f77622', 'y': '#feae34', 'g': '#3e8948', 'G': '#63c74d', 'b': '#124e89', 'n': '#262b44', 'c': '#2ce8f5', 's': '#c0cbdc', 'S': '#5a6988', 't': '#b86f50', 'T': '#733e39', 'p': '#f6757a'}


BIG = 1                 # 1.36 while the big version of the pictures is drawn


class Art:
    def __init__(s, w, h):
        s.k = BIG
        s.w, s.h = round(w * s.k), round(h * s.k)
        s.g = [[' '] * s.w for _ in range(s.h)]

    def fill(s, test, c):
        """Paints every cell whose middle passes the test. x to the right, y down."""
        for y in range(s.h):
            for x in range(s.w):
                if test((x + .5) / s.k, (y + .5) / s.k):
                    s.g[y][x] = c
        return s

    def disc(s, cx, cy, r, c, r0=0):
        return s.fill(lambda x, y: r0 <= math.hypot(x - cx, y - cy) < r, c)

    def rect(s, x0, y0, x1, y1, c):
        return s.fill(lambda x, y: x0 <= x < x1 and y0 <= y < y1, c)

    def line(s, x0, y0, x1, y1, w, c):
        def t(x, y):
            dx, dy = x1 - x0, y1 - y0
            k = max(0, min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)))
            return math.hypot(x - x0 - k * dx, y - y0 - k * dy) < w / 2
        return s.fill(t, c)

    def poly(s, P, c):
        def t(x, y):
            i = False
            for (ax, ay), (bx, by) in zip(P, P[1:] + P[:1]):
                if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
                    i = not i
            return i
        return s.fill(t, c)

    def rows(s, x, y, R):
        x, y = round(x * s.k), round(y * s.k)
        for j, r in enumerate(R):
            for i, c in enumerate(r):
                if c not in ' .' and 0 <= y + j < s.h and 0 <= x + i < s.w:
                    s.g[y + j][x + i] = c
        return s

    def edge(s, c='k'):
        """A line around everything that is painted so far."""
        old = [r[:] for r in s.g]
        for y in range(s.h):
            for x in range(s.w):
                if old[y][x] == ' ' and any(0 <= y + b < s.h and 0 <= x + a < s.w and old[y + b][x + a] != ' ' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    s.g[y][x] = c
        return s


FONT = {'L': '#..,#..,#..,#..,###', 'A': '.#.,#.#,###,#.#,#.#', 'S': '.##,#..,.#.,..#,##.', 'T': '###,.#.,.#.,.#.,.#.', 'R': '##.,#.#,##.,#.#,#.#', 'I': '#,#,#,#,#', 'N': '#..#,##.#,#.##,#..#,#..#', ' ': '..,..,..,..,..'}


def words(t, c, k):
    G = [''] * 5
    for ch in t:
        for i, r in enumerate(FONT[ch].split(',')):
            G[i] += r + '.'
    a = Art((len(G[0]) + 1) * k, 5 * k + 2)
    for j, r in enumerate(G):
        for i, q in enumerate(r):
            if q == '#':
                a.rect(1 + i * k, 1 + j * k, 1 + (i + 1) * k, 1 + (j + 1) * k, c)
    return a.edge()


def star(a, cx, cy, r, c, n=4, q=.35, t0=-math.pi / 2):
    return a.poly([(cx + math.cos(t0 + i * math.pi / n) * (r if i % 2 == 0 else r * q), cy + math.sin(t0 + i * math.pi / n) * (r if i % 2 == 0 else r * q)) for i in range(2 * n)], c)


def gear(a, cx, cy, r, c, n=8):
    for i in range(n):
        t = i * 2 * math.pi / n + .2
        a.line(cx, cy, cx + math.cos(t) * (r + 1.2), cy + math.sin(t) * (r + 1.2), 2.6, c)
    return a.disc(cx, cy, r, c)


def crate(a, x, y):
    return a.rect(x, y, x + 9, y + 7, 't').rect(x + 1, y + 1, x + 8, y + 6, 'y').line(x + 1, y + 1, x + 8, y + 6, 1.5, 't').rect(x, y, x + 9, y + 1, 'T').rect(x, y + 6, x + 9, y + 7, 'T')


def night():
    a = Art(32, 17).fill(lambda x, y: abs(x - 16) + max(0, abs(y - 8.5) - 5) * 1.3 < 15.9 and 0 < y < 17, 'n')
    a.disc(9.5, 8.5, 5.6, 'y').disc(12.4, 7, 4.7, 'n')
    star(a, 24, 5, 2.9, 'w'), star(a, 18.5, 12.5, 2.2, 'w'), star(a, 26.5, 11.5, 1.8, 'c')
    a.rows(15, 3, ['wwww', '..w.', '.w..', 'wwww'])
    return a.edge('y')


def box():
    a = Art(34, 17)
    for x, y in ((2, 9), (12, 9), (7, 1)):
        crate(a, x, y)
    a.rect(23, 4, 32, 16, 'r').rect(22, 6, 33, 14, 'r').rect(22, 7, 33, 8, 's').rect(22, 12, 33, 13, 's').rect(24, 5, 26, 15, 'p')
    return a.edge()


def tools():
    a = Art(38, 17)
    gear(a, 19, 8.5, 5.6, 'y').disc(19, 8.5, 2.6, ' ')
    a.line(6, 6, 6, 13, 2.2, 's').disc(6, 4, 3.6, 's').rect(5, -1, 7, 4, ' ').disc(6, 13.4, 2.8, 's').disc(6, 13.4, 1.1, ' ')       # wrench
    a.rect(31, 5, 33, 16, 't').rect(28, 1, 36, 6, 's').rect(27, 2, 28, 5, 's').rect(28, 1, 36, 2, 'w')                               # hammer
    return a.edge()


def comet():
    a = Art(34, 17)
    for y0, l, c, w in ((8.5, 1, 'r', 6.4), (4.5, 7, 'r', 3.5), (12.5, 5, 'r', 3.5), (8.5, 6, 'o', 4.4), (5.5, 12, 'o', 2.4), (12, 11, 'o', 2.4), (8.5, 12, 'y', 3)):
        a.poly([(l, y0), (24, y0 - w), (24, y0 + w)], c)
    a.edge().disc(25, 8.5, 8, 'k').disc(25, 8.5, 6.9, 'S').disc(25.6, 9.2, 6, 'k')
    # a skull on the ball
    a.disc(25, 7.6, 4, 'w').rect(23, 10, 27, 13, 'w').rect(22.6, 7, 24.4, 9, 'k').rect(25.8, 7, 27.6, 9, 'k').rect(24, 11.6, 25, 13, 'k').rect(25.6, 11.6, 26.4, 13, 'k')
    return a


def compass():
    a = Art(34, 17).fill(lambda x, y: ((x - 17) / 16.5) ** 2 + ((y - 8.5) / 7.6) ** 2 < 1 and abs(y - 8.5) < 8.4 * (1 - (abs(x - 17) / 17) ** 1.6), 'w')
    a.edge().disc(17, 8.5, 6.6, 'b').disc(17, 8.5, 5.4, 'c')
    star(a, 17, 8.5, 6.4, 'b', 4, .3), star(a, 17, 8.5, 4, 'y', 4, .45).disc(17, 8.5, 1.6, 'k')
    return a


def hook():
    a = Art(32, 17)
    a.line(15, 0, 15, 5, 1.8, 'S').rect(12, 3, 18, 6, 'r').line(15, 6, 15, 8.6, 2.2, 's')
    a.fill(lambda x, y: 2.6 < math.hypot(x - 14.2, y - 11.4) < 5 and not (x < 13.5 and y < 11.4), 's').edge()
    for x in (0, 23):
        crate(a, x, 9)
    return a


def pot():
    a = Art(34, 17)
    a.rect(10, 8, 24, 14, 'S').fill(lambda x, y: ((x - 17) / 7) ** 2 + ((y - 13) / 3.6) ** 2 < 1 and y > 13, 'S').rect(8, 9, 26, 10.9, 'S').rect(9, 7, 25, 9, 's').rect(11, 10, 13, 14, 's').rect(12, 6, 22, 7, 'o')
    a.rect(2, 1, 3, 6, 's').rect(4, 1, 5, 6, 's').rect(6, 1, 7, 6, 's').rect(2, 5, 7, 7, 's').rect(4, 7, 5, 16, 's')          # fork
    a.poly([(29, 1), (32.4, 4), (32, 9), (29, 9)], 's').rect(29, 9, 31, 16, 'T').edge()
    for x in (13, 17, 21):
        a.rows(x - 1, 0, ['.w', 'w.', '.w', 'w.'])
    return a


def bolt():
    a = Art(34, 17).disc(17, 8.5, 8.4, 'n').disc(17, 8.5, 8.4, 'c', 7.2)
    a.poly([(19.5, .6), (11, 9.6), (16, 9.6), (13.6, 16.6), (23.4, 6.8), (18, 6.8), (21.6, .6)], 'y')
    for s in (-1, 1):
        for y0 in (5, 11):
            x = 17 + s * 9.5
            a.line(x, y0, x + s * 3, y0 - 2, 1.5, 'c').line(x + s * 3, y0 - 2, x + s * 4, y0 + 1, 1.5, 'c').line(x + s * 4, y0 + 1, x + s * 7, y0 - 1, 1.5, 'c')
    return a


def garden():
    """A long strip: a vine with flowers and tomatoes."""
    a = Art(82, 7)
    a.fill(lambda x, y: abs(y - 3.6 - 1.5 * math.sin(x * .3)) < .8, 'g')
    for i in range(9):
        x = 5 + i * 9
        y = int(3.6 + 1.5 * math.sin(x * .3))
        if i % 2:
            a.rows(x - 2, y - 2, ['.rr.', 'rrwr', 'rrrr', '.rr.'])
        else:
            c = 'wpy'[i // 2 % 3]
            a.rows(x - 2, y - 2, [q.replace('#', c) for q in ('.##.', '#oo#', '#oo#', '.##.')])
        a.rows(x + 2, max(0, y - 1), ['.GG', 'GGG', 'GG.'])
    return a


def stripes(n, a, b):
    """A strip of slanted warning stripes."""
    return Art(n, 6).fill(lambda x, y: True, a).fill(lambda x, y: (x + y) % 8 < 4, b)


def zig(n, a, b):
    return Art(n, 6).fill(lambda x, y: y > abs((x % 8) - 4) + .6, a).fill(lambda x, y: y > abs((x % 8) - 4) + 2.6, b)


def teeth(n):
    return Art(n, 6).rect(0, 0, n, 6, 'r').fill(lambda x, y: y < 5 - abs((x % 6) - 3) * 1.6 or y > 1.6 + abs(((x + 3) % 6) - 3) * 1.6 + 1.2, 'w')


def dots(n, a, b):
    return Art(n, 6).fill(lambda x, y: abs((x % 8) - 4) + abs(y - 3) < 2.9, a).fill(lambda x, y: abs((x % 8) - 4) + abs(y - 3) < 1.2, b)


def checks():
    return Art(6, 6).fill(lambda x, y: (x // 3 + y // 3) % 2 == 0, 'r').fill(lambda x, y: (x // 3 + y // 3) % 2 == 1, 'w')


# wagon: [painting, middle, height of the middle, widest, highest (metres)]. A strip (width 0) is repeated along the whole wagon
WALLS = {
    'sleeper': [(night, -.2, 2.93, 3.4, 1.8), (lambda: dots(8, 'y', 'w'), 0, 1.62, 0, .7)],
    'storage': [(box, 0, 2.93, 4.5, 1.8), (lambda: zig(8, 'T', 'y'), 0, 1.62, 0, .7)],
    'workshop': [(tools, .9, 2.93, 4.5, 1.8), (lambda: dots(8, 'y', 'k'), 0, 1.62, 0, .7)],
    'cannon': [(comet, 0, 2.93, 4.4, 1.8), (lambda: teeth(6), 0, 1.62, 0, .7)],
    'lookout': [(compass, -.2, 2.93, 3.4, 1.8), (lambda: zig(8, 'b', 'w'), 0, 1.62, 0, .7)],
    'crane': [(hook, 0, 2.93, 4.2, 1.8), (lambda: stripes(8, 'k', 'y'), 0, 1.62, 0, .7)],
    'greenhouse': [(lambda: garden(), 0, 1.6, 9, .8)],
    'kitchen': [(pot, 0, 2.93, 3.7, 1.8), (lambda: checks(), 0, 1.62, 0, .7)],
    'generator': [(bolt, .9, 2.93, 4.5, 1.8), (lambda: stripes(8, 'n', 'o'), 0, 1.62, 0, .7)],
    'tender': [(lambda: words('LAST TRAIN', 'y', 2), 0, 1.7, 8.8, .9)],
}


def sizes(f, two):
    global BIG
    L = [f()]
    if two:
        BIG = 1.36
        L.append(f())
        BIG = 1
    return L


if __name__ == '__main__':
    import json
    import os
    import sys
    out = ['// Written by blender/art.py. One letter is one colour, a space is bare wall. [middle, height, widest, highest, rows, the same bigger]; widest 0: repeated along the wagon', f'export const INK = {json.dumps(INK)};', 'export const ART = {']
    for n, L in WALLS.items():
        out += [f'  {n}: ['] + [f'    [{x}, {z}, {w}, {h}, ' + ', '.join('[' + ', '.join("'" + ''.join(r) + "'" for r in a.g) + ']' for a in sizes(f, h > 1)) + '],' for f, x, z, w, h in L] + ['  ],']
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'art.js'), 'w').write('\n'.join(out + ['};', '']))
    if len(sys.argv) > 1:
        from PIL import Image
        im, y = Image.new('RGB', (700, 1900), '#7a7a70'), 6
        for L in WALLS.values():
            for f, *_, h in L:
              for a in sizes(f, h > 1)[-1:]:
                for j, r in enumerate(a.g):
                    for i, c in enumerate(r):
                        if c != ' ':
                            im.paste(INK[c], (6 + i * 7, y + j * 7, 13 + i * 7, y + j * 7 + 7))
                y += a.h * 7 + 6
        im.save(sys.argv[1])
