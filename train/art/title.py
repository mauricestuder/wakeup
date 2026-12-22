"""Takes everything that moves out of the title picture: python3 art/title.py drawn.png
Smoke, steam, scarf and lightning go away and the holes are filled with pieces from right next to them. js/title.js draws them again.
Writes title.png and title-mask.png (red: 3 = fire light in the windows, green: how much a flash lights the clouds)."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.dirname(os.path.abspath(__file__)); W, H = 416, 234
Q = 5  # half a patch


def poly(*p):
    m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(p, fill=255); return np.asarray(m) > 0


def grow(m, n):
    for _ in range(n):
        k = m.copy(); k[1:] |= m[:-1]; k[:-1] |= m[1:]; k[:, 1:] |= m[:, :-1]; k[:, :-1] |= m[:, 1:]; m = k
    return m


def fill(a, hole, src, reach=60, q=Q):
    """fills a hole from its edge inwards, always with the best fitting piece of the picture"""
    a = a.astype(np.float32).copy(); hole = hole.copy(); conf = (~hole).astype(np.float32); ok = src & ~hole
    P = np.pad(~ok, q, constant_values=True); S = np.lib.stride_tricks.sliding_window_view(P, (2 * q + 1, 2 * q + 1)); good = ~S.any((2, 3))
    while hole.any():
        edge = hole & grow(~hole, 1); g = a.mean(2); gy, gx = np.gradient(np.where(hole, 0, g)); best = None
        for y, x in zip(*np.where(edge)):
            y0, y1, x0, x1 = max(0, y - q), min(H, y + q + 1), max(0, x - q), min(W, x + q + 1); c = conf[y0:y1, x0:x1].mean(); k = ~grow(hole[y0:y1, x0:x1], 1); d = (np.hypot(gx, gy)[y0:y1, x0:x1] * k).max(); s = c * (d + 4)
            if best is None or s > best[0]: best = (s, y, x, c)
        _, y, x, c = best; t, b, l, r = min(q, y), min(q, H - 1 - y), min(q, x), min(q, W - 1 - x); known = ~hole[y - t:y + b + 1, x - l:x + r + 1]; T = a[y - t:y + b + 1, x - l:x + r + 1]
        ys, xs = np.where(good[max(0, y - reach):y + reach, max(0, x - reach):x + reach]); ys += max(0, y - reach); xs += max(0, x - reach); assert len(ys), (y, x)
        oy, ox = np.mgrid[-t:b + 1, -l:r + 1]; C = a[ys[:, None, None] + oy, xs[:, None, None] + ox]; e = (((C - T) ** 2).sum(3) * known).sum((1, 2)) / known.sum() + .02 * ((ys - y) ** 2 + (xs - x) ** 2); n = e.argmin()
        T[~known] = C[n][~known]; conf[y - t:y + b + 1, x - l:x + r + 1][~known] = c; hole[y - t:y + b + 1, x - l:x + r + 1] = False
    return a.astype(np.uint8)


if __name__ == '__main__':
    A = np.asarray(Image.open(sys.argv[1]).convert('RGB')); r, g, b = (A[..., i].astype(int) for i in range(3)); Y, X = np.mgrid[:H, :W]
    train = poly((90, 188), (90, 156), (95, 148), (103, 146), (105, 135), (130, 127), (137, 129), (129, 144), (140, 136), (172, 127), (190, 125), (203, 132), (212, 126), (224, 129), (232, 128), (224, 113), (232, 103), (262, 94), (292, 93), (303, 100), (330, 106), (324, 82), (355, 82), (350, 105), (372, 118), (372, 160), (404, 190), (404, 196), (90, 196))
    sky = ~train & (Y < 118 + (X < 230) * 40)
    smoke = poly((110, 78), (122, 77), (150, 77), (166, 73), (188, 70), (203, 55), (222, 49), (245, 51), (250, 53), (262, 46), (280, 44), (292, 46), (300, 51), (312, 54), (318, 59), (332, 60), (344, 70), (352, 81), (324, 81), (322, 87), (305, 89), (292, 90), (275, 94), (262, 94), (246, 91), (232, 99), (206, 106), (190, 107), (175, 106), (160, 111), (138, 110), (118, 103), (112, 92)) & ~train
    bolt = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in ((0, 86, 58, 148), (78, 32, 118, 64), (166, 54, 180, 74), (176, 104, 190, 119)): bolt[y0:y1, x0:x1] |= ((b - g > 48) & (r > 62))[y0:y1, x0:x1]
    a = fill(A, grow(bolt, 2), sky & ~smoke & ~grow(bolt, 2), 40)
    near = smoke & (X > 286)  # next to the chimney only warm evening sky
    a = fill(a, near, sky & ~smoke & ~grow(train, 3) & (X > 262) & (b < r * .62), 90)
    smoke = smoke & ~near
    a = fill(a, smoke, sky & ~grow(train, 3) & (Y < np.where(X > 290, 76, 118)) & ~((X > 300) & (b > r * .8)), 90)
    scarf = grow((r > 105) & (g < 75) & (b < 90) & (r - g > 70) & poly((218, 119), (249, 119), (252, 132), (236, 133), (218, 128)), 1) & (X < 250)
    scarf |= grow(scarf, 1) & (X < 232)
    a = fill(a, scarf, (Y > 100) & (Y < 150) & (X > 190) & (X < 262), 26, 2)
    light = np.minimum(r, g) > 70
    steam = (light & (r - g < 75) & (g > 58) & (b > 60) & (Y > 172) & (Y < 195) & (X > 100) & (X < 347)) | (np.asarray(Image.open(sys.argv[2])) == 2 if len(sys.argv) > 2 else False)
    steam = grow(steam & ~poly((250, 172), (312, 158), (316, 166), (256, 184)), 1) & (Y > 172) & (Y < 195)
    a = fill(a, steam, (Y > 160) & (Y < 197) & (X > 92) & (X < 350), 45, 3)
    a[steam] = a[steam] * .5  # it is dark under the train
    fire = (r > 150) & (g > 60) & (b < 90) & (r - b > 90) & (poly((238, 113), (249, 113), (247, 140), (238, 140)) | poly((263, 109), (267, 109), (267, 124), (264, 124)) | poly((275, 110), (284, 109), (284, 127), (275, 129)))
    m = np.zeros((H, W, 3), np.uint8); m[..., 0][fire] = 3; dark = np.clip((250 - X) / 110, 0, 1) * np.clip((182 - Y) / 45, 0, 1) * ~train; m[..., 1] = np.asarray(Image.fromarray((dark * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))) * ~train
    Image.fromarray(a).quantize(200, method=Image.Quantize.MAXCOVERAGE, kmeans=3, dither=0).save(f'{OUT}/title.png', optimize=True); Image.fromarray(m).save(f'{OUT}/title-mask.png', optimize=True)
    v = A.copy() // 2
    for k, c in ((smoke, (255, 0, 0)), (grow(bolt, 2), (255, 0, 255)), (scarf, (0, 255, 0)), (steam, (0, 255, 255)), (fire, (255, 255, 0))): v[k] = (v[k] + np.array(c)) // 2
    if len(sys.argv) > 3: Image.fromarray(v).resize((W * 3, H * 3), 0).save(sys.argv[3])
