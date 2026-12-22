"""Round frames made of pixel steps, for all panels, menus and buttons: python art/frames.py writes frames.css
Every frame is a small picture that CSS cuts into nine parts (border-image), so it fits any size."""
from math import sqrt
from urllib.parse import quote


def inset(R):
    return [round(R - sqrt(R * R - (R - y - .5) ** 2)) for y in range(R)]


def shape(n, R):
    q = inset(R)
    return {(x, y) for y in range(n) for x in range(n) if (k := q[min(y, n - 1 - y)] if min(y, n - 1 - y) < R else 0) <= x < n - k}


def rim(s):
    return {(x, y) for x, y in s if not {(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)} <= s}


def svg(n, m, cells):
    """cells: (x, y) -> colour. Runs of one colour become one rectangle."""
    out = ''
    for y in range(m):
        x = 0
        while x < n:
            c, x0 = cells.get((x, y)), x
            while x < n and cells.get((x, y)) == c:
                x += 1
            if c:
                out += f'<rect x="{x0}" y="{y}" width="{x - x0}" height="1" fill="{c[:7]}"' + (f' fill-opacity="{int(c[7:], 16) / 255:.2f}"' if len(c) > 7 else '') + '/>'
    return "url('data:image/svg+xml," + quote(f'<svg xmlns="http://www.w3.org/2000/svg" width="{n}" height="{m}" viewBox="0 0 {n} {m}" shape-rendering="crispEdges">{out}</svg>', safe=" =:/") + "')"


def frame(R, fill, edge=None, low=None, n=None):
    """low: a darker line at the bottom, so that a button looks thick"""
    n = n or 2 * R + 1
    s = shape(n, R)
    c = {p: fill for p in s}
    if low:
        c.update({(x, y): low for x, y in s if (x, y + 1) not in s})
    if edge:
        c.update({p: edge for p in rim(s)})
    return svg(n, n, c)


def plate(rim_, lit, top, bottom, edge, side):
    """title button: dark outline, metal rim, two shades, a rivet in every corner, a thick edge below"""
    R, n = 7, 17
    s = shape(n, R)
    a = rim(s)
    b = rim(s - a)
    c = {(x, y + 2): '#181425' for x, y in s} | {(x, y + 1): side for x, y in s - a}
    c |= {(x, y): '#181425' for x, y in s} | {(x, y): top if y < 8 else bottom for x, y in s - a} | {(x, y): edge if y > 12 else rim_ for x, y in b}
    for x, y in ((4, 4), (12, 4), (4, 12), (12, 12)):
        c[x, y] = lit
    return svg(n, n + 2, c)


def steps(u, q):
    """the same corners as a cut-out, for bars and pictures"""
    pts = []
    for y, k in enumerate(q):
        pts += [(k * u, y * u), (k * u, (y + 1) * u)] if y == 0 else [(k * u, y * u), (k * u, (y + 1) * u)]
    pts = pts[::-1] + [(q[0] * u, 0)]
    A = pts
    f = lambda v, far: ('0' if v == 0 else f'{v}px') if not far else ('100%' if v == 0 else f'calc(100% - {v}px)')
    ring = [(f(x, 0), f(y, 0)) for x, y in A] + [(f(x, 1), f(y, 0)) for x, y in A[::-1]] + [(f(x, 1), f(y, 1)) for x, y in A] + [(f(x, 0), f(y, 1)) for x, y in A[::-1]]
    out = [p for i, p in enumerate(ring) if i == 0 or p != ring[i - 1]]
    return 'polygon(' + ', '.join(' '.join(p) for p in out) + ')'


V = {
    'panel': frame(8, '#181425d8', '#3a4466'), 'panel6': frame(6, '#181425d8', '#3a4466'),
    'sheet': frame(8, '#ead4aa', '#733e39'), 'tut': frame(6, '#181425', '#feae34'),
    'btn': frame(6, '#c28569', None, '#8f5a4a'), 'btnbig': frame(6, '#a22633', None, '#5e1a28'), 'btndark': frame(6, '#262b44', None, '#181425'), 'btntab': frame(6, '#181425'), 'btnskip': frame(4, '#3a4466', None, '#262b44'),
    'card': frame(6, '#e4c496', '#c28569'), 'cardown': frame(6, '#c9c98a', '#8f9a5a'),
    'keyp': frame(4, '#ead4aa', None, '#c28569'), 'keyg': frame(4, '#feae34', None, '#f77622'), 'chip': frame(4, '#181425'), 'chipg': frame(4, '#265c42'),
    'play': plate('#feae34', '#ead4aa', '#c0333f', '#8a1c2a', '#f77622', '#68242c'), 'playh': plate('#feae34', '#ead4aa', '#5d3480', '#432462', '#f77622', '#2e1646'), 'play2': plate('#8b9bb4', '#ffffff', '#3a4466', '#262b44', '#5a6988', '#3a4466'),
}
for k, (f, e) in {'round': ('#181425a8', '#c0cbdc'), 'roundhot': ('#733e39e0', '#feae34'), 'roundon': ('#f77622e0', '#fee761'), 'roundteach': ('#a22633', '#feae34')}.items():
    V[k] = frame(12, f, e, n=25)
css = ':root {\n' + ''.join(f'  --f-{k}: {v};\n' for k, v in V.items())
css += f'  --cut2: {steps(2, [2, 1])};\n  --cut3: {steps(3, [2, 1])};\n  --cut4: {steps(3, [4, 2, 1, 1])};\n}}\n'
import os
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'frames.css'), 'w').write(css)
print(len(css), 'bytes')
