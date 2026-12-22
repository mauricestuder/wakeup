"""Cuts the drawn sheet into game pictures: python3 art/cut.py sheet.png
The sheet's pixels are about 4 wide but not even, so the grid lines are searched for in every picture."""
import os, sys
import numpy as np
from PIL import Image
from collections import deque
OUT = os.path.dirname(os.path.abspath(__file__)); INK = (24, 20, 37)
IC = [['mia', 'finn', 'otto', 'rosa', 'wrench'], ['engine', 'tender', 'sleeper', 'storage', 'workshop'], ['cannon', 'lookout', 'crane', 'greenhouse', 'kitchen'], ['generator', 'bow', 'shovel', 'coat', 'boots']]
YS = [(30, 215), (245, 385), (408, 575), (598, 765)]
XS = [[(10, 200), (212, 395), (405, 592), (632, 800), (840, 1000)], [(10, 246), (248, 416), (434, 611), (630, 811), (833, 1012)], [(10, 196), (218, 400), (420, 609), (630, 814), (833, 1012)], [(10, 208), (250, 430), (440, 612), (644, 818), (853, 1002)]]
SC = [('stop', 13, 807, 338, 1115), ('forge', 350, 807, 674, 1115), ('friends', 687, 807, 1010, 1115), ('boss-chief', 13, 1130, 338, 1470), ('boss-iron', 350, 1130, 674, 1470), ('boss-plough', 687, 1130, 1010, 1470)]


def lines(e):
    """best grid lines: 3 to 5 apart, as many colour edges on them as possible"""
    n = len(e) + 1; e = np.concatenate([[0], e, [0]]) / (e.mean() + 1e-6); best = np.full(n + 1, -1e9); best[0] = 0; frm = np.zeros(n + 1, int)
    for i in range(1, n + 1):
        for d, c in ((3, .9), (4, 0), (5, .9)):
            if i >= d and best[i - d] + e[i] - c > best[i]: best[i], frm[i] = best[i - d] + e[i] - c, i - d
    i = max(range(n - 4, n + 1), key=lambda q: best[q]); L = [i]
    while i > 0: i = frm[i]; L.append(i)
    return L[::-1]


def shrink(a, mask=None):
    f = a.astype(int); X = lines(np.abs(np.diff(f, axis=1)).sum((0, 2))); Y = lines(np.abs(np.diff(f, axis=0)).sum((1, 2)))
    o = np.zeros((len(Y) - 1, len(X) - 1, 3), np.uint8); m = np.zeros(o.shape[:2], bool)
    for j in range(len(Y) - 1):
        for i in range(len(X) - 1):
            c = a[Y[j]:Y[j + 1], X[i]:X[i + 1]].reshape(-1, 3).astype(int); d = np.abs(c[:, None] - c[None]).sum(2); o[j, i] = c[d.sum(1).argmin()]  # the most typical colour
            if mask is not None: m[j, i] = mask[Y[j]:Y[j + 1], X[i]:X[i + 1]].mean() > .5
    return o, m


def free(a, bg):
    """True where something is drawn. Empty places inside count as empty when they are big"""
    e = np.abs(a.astype(int) - bg).max(2) < 9; h, w = e.shape; seen = np.zeros((h, w), bool); out = np.ones((h, w), bool)
    for y in range(h):
        for x in range(w):
            if e[y, x] and not seen[y, x]:
                q, L, edge = deque([(y, x)]), [], False; seen[y, x] = True
                while q:
                    p = q.popleft(); L.append(p); edge |= p[0] in (0, h - 1) or p[1] in (0, w - 1)
                    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                        v, u = p[0] + dy, p[1] + dx
                        if 0 <= v < h and 0 <= u < w and e[v, u] and not seen[v, u]: seen[v, u] = True; q.append((v, u))
                if edge or len(L) > 90:
                    for p in L: out[p] = False
    return out


def save(o, name, m=None):
    im = Image.fromarray(o); p = im.quantize(120, method=Image.Quantize.MAXCOVERAGE, kmeans=4, dither=0).convert('RGB')
    if m is not None:
        r = np.dstack([np.asarray(p), m * 255]).astype(np.uint8); ys, xs = np.where(m); r = np.pad(r[ys.min():ys.max() + 1, xs.min():xs.max() + 1], ((1, 1), (1, 1), (0, 0))); k = r[..., 3] > 0; g = np.zeros_like(k)
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)): g |= np.roll(k, s, ax)
        r[g & ~k] = (*INK, 255); h, w = r.shape[:2]; W, H = max(50, w), 48  # all the same size
        q = np.zeros((H, W, 4), np.uint8); t = max(0, H - h) // 2; q[t:t + h, (W - w) // 2:(W - w) // 2 + w] = r[-H:]; p = Image.fromarray(q)
    p.save(f'{OUT}/{name}.png', optimize=True); print(name, p.size, os.path.getsize(f'{OUT}/{name}.png'))


if __name__ == '__main__':
    A = np.asarray(Image.open(sys.argv[1]).convert('RGB'))
    for r, (y0, y1) in enumerate(YS):
        for n, (x0, x1) in zip(IC[r], XS[r]):
            a = A[y0:y1, x0:x1]; o, m = shrink(a, free(a, np.array([15, 14, 34]))); save(o, 'i-' + n, m)
    for n, x0, y0, x1, y1 in SC: o, _ = shrink(A[y0:y1, x0:x1]); save(o, n)
