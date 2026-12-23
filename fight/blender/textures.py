"""Draws the tileable textures of the places into ../art/tex: python textures.py
<name>.webp is the colour. <name>_n.webp holds the bumps in red and green (normal) and the roughness in blue.
FONTS: a folder with big.ttf, sedg.ttf and mark.ttf (fight/CREDITS.txt says where they come from)."""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'tex'))
FONTS = os.environ.get('FONTS', '.')
N = 512
rng = np.random.default_rng(7)
Y, X = np.mgrid[0:N, 0:N] / N


def noise(lo, hi, slope=1.0, sx=1.0, sy=1.0):
    """Noise that repeats without a seam. lo, hi: waves per tile, slope: how much softer the small waves are. 0 mean, about -1..1"""
    f = np.fft.fft2(rng.normal(size=(N, N)))
    fx, fy = np.meshgrid(np.fft.fftfreq(N) * N * sx, np.fft.fftfreq(N) * N * sy)
    r = np.hypot(fx, fy)
    f *= np.where((r >= lo) & (r <= hi), 1 / np.maximum(r, 1) ** slope, 0)
    n = np.fft.ifft2(f).real
    return n / (n.std() * 2.5)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, s):
    return nd.gaussian_filter(a, s, mode='wrap')


def hexc(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255


def mix(a, b, t):
    return a + (b - a) * np.asarray(t)[..., None]


def cracks(n, wid=1.0, wander=.05):
    """thin lines where two cells of points meet"""
    p = rng.random((n, 2))
    wx, wy = noise(3, 30, 1.4) * wander, noise(3, 30, 1.4) * wander
    d = np.stack([np.hypot((X + wx - a + .5) % 1 - .5, (Y + wy - b + .5) % 1 - .5) for a, b in p])
    d.sort(0)
    return 1 - step(0, .006 * wid, d[1] - d[0]), d


def bricks(cols, rows, gap, shift=.5):
    """0..1 height of a wall of bricks, and a random number per brick"""
    row = np.floor(Y * rows)
    u = X * cols + (row % 2) * shift
    fx, fy = u % 1, (Y * rows) % 1
    ex = np.minimum(fx, 1 - fx) / cols
    ey = np.minimum(fy, 1 - fy) / rows
    e = np.minimum(ex, ey) + noise(20, 120, .6) * .0009
    ids = rng.random((rows, cols * 2))
    return step(gap * .5, gap * .5 + .004, e), ids[row.astype(int), np.floor(u % cols).astype(int)]


def save(name, col, h, rough, bump=4.0, q=82):
    os.makedirs(OUT, exist_ok=True)
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * bump
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * bump
    k = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
    n = np.stack([.5 - gx * k * .5, .5 + gy * k * .5, np.clip(rough, 0, 1)], -1)
    for a, end in ((col, ''), (n, '_n')):
        Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, f'{name}{end}.webp'), quality=q, method=6)


def asphalt():
    st = noise(60, 250, 0)
    big = noise(1, 6, 1.2)
    cr, _ = cracks(5, 1.1)
    cr = cr * step(-.1, .5, noise(1, 4))
    h = st * .16 + noise(20, 80, .5) * .1 - cr * 1.0
    c = mix(hexc('#4a4b4d'), hexc('#5d5d5c'), .5 + big * .5) * (1 + st * .22)[..., None]
    c = mix(c, hexc('#8d8a84'), step(.75, 1.15, st) * .5)
    save('asphalt', mix(c, hexc('#222224'), cr * .8), h, .86 + st * .06 - step(.2, .9, big) * .12, 2.6)


def concrete():
    big, fine = noise(1, 8, 1.3), noise(40, 200, .4)
    drip = noise(2, 60, .7, 1, 14)
    pores = step(1.0, 1.3, noise(25, 90, .3))
    c = mix(hexc('#8c8a85'), hexc('#a5a29b'), .5 + big * .5) * (1 + fine * .05 - .1 * step(.1, 1, drip))[..., None]
    save('concrete', mix(c, hexc('#4c4a47'), pores * .7), fine * .05 + big * .25 - pores * .5, .84 + big * .06, 2.2)


def brick():
    h, r = bricks(6, 20, .008)
    fine, big = noise(30, 200, .4), noise(1, 6, 1.2)
    c = mix(hexc('#7c3f2d'), hexc('#a3573d'), r)
    c = mix(c, hexc('#5a3128'), step(.8, .95, r) * .8) * (1 + fine * .16 + big * .1)[..., None]
    mortar = hexc('#8e857a') * (1 + fine * .15)[..., None]
    save('brick', mix(mortar, c, h), h * (.75 + r * .2) + fine * .12, .92 - h * .06, 3.2)


def tile():
    h, r = bricks(4, 8, .007)
    big = noise(1, 6, 1.2)
    c = mix(hexc('#dcdcd2'), hexc('#efeee6'), r) * (1 + big * .035)[..., None]
    cr, d = cracks(26, .8, .01)
    cr = cr * h * step(.9, 1.0, r)
    grime = step(.2, 1.2, noise(2, 30, .8))
    c = mix(mix(hexc('#7d786c'), c, h), hexc('#8d8468'), grime * .22)
    save('tile', mix(c, hexc('#5a564c'), cr * .8), h * .8 + r * .1 * h - cr * .3, .7 - h * .55 + grime * .25, 3.0)


def slab():
    h, r = bricks(3, 3, .008, .5)
    fine, big = noise(40, 220, .3), noise(1, 8, 1.2)
    c = mix(hexc('#75736e'), hexc('#8f8b84'), r) * (1 + fine * .11 + big * .1)[..., None]
    gum = step(1.35, 1.45, noise(6, 24, .3))
    save('slab', mix(mix(hexc('#3e3c39'), c, h), hexc('#4b4946'), gum * .6), h * .8 + fine * .07, .82 + big * .08, 2.8)


def metal():
    big, fine = noise(1, 8, 1.2), noise(60, 250, .2)
    rust = step(.55, 1.0, noise(2, 60, 1.0) + .35 * noise(3, 60, .9, 1, 8))
    scr = step(1.25, 1.6, noise(5, 200, .3, 1, .06))
    c = np.ones((N, N, 3)) * .86 * (1 + big * .06 + fine * .03)[..., None]
    c = mix(c, hexc('#ffffff'), scr * .3)
    c = mix(c, mix(hexc('#6e3a1e'), hexc('#9a5527'), .5 + fine * .5), rust)
    save('metal', c, fine * .04 - rust * .25 * (1 + fine) - scr * .1, .5 + rust * .42 + big * .06, 2.5)


def corr():
    """the wall of a container: 5 ridges per tile, painted, with rust running down"""
    u = (X * 5) % 1
    ridge = step(.1, .24, u) * (1 - step(.6, .74, u))
    big, fine = noise(1, 8, 1.2), noise(60, 250, .2)
    rust = step(.75, 1.25, noise(2, 60, .9, 1, 5) + .3 * noise(2, 50, 1))
    c = np.ones((N, N, 3)) * .84 * (1 + big * .08 + fine * .03)[..., None]
    c = mix(c, mix(hexc('#6e3a1e'), hexc('#8a4a24'), .5 + fine * .5), rust * .85)
    save('corr', c * (.82 + ridge * .18)[..., None], ridge * 2.2 + fine * .03 - rust * .12, .55 + rust * .35, 2.6)


def wood():
    k = 5
    row = np.floor(Y * k).astype(int)
    r = rng.random(k)[row]
    g = np.stack([np.roll(noise(2, 160, .9, .12, 1.0), i * 97, 1) for i in range(k)])
    g = np.take_along_axis(g, row[None], 0)[0]
    fy = (Y * k) % 1
    e = step(.0, .03, np.minimum(fy, 1 - fy))
    c = mix(hexc('#6e5238'), hexc('#96744f'), np.clip(.5 + g * .45 + (r - .5) * .6, 0, 1))
    save('wood', mix(hexc('#231a12'), c, e), e * .9 + g * .16, .74 + g * .1, 3)


def plaster():
    big, fine = noise(1, 7, 1.2), noise(30, 220, .5)
    drip = step(.1, 1.2, noise(1, 60, .8, 1, 10))
    gone = step(.95, 1.0, noise(1, 24, 1.3))
    c = np.ones((N, N, 3)) * .9 * (1 + big * .07 + fine * .05 - drip * .16)[..., None]
    save('plaster', mix(c, hexc('#8f7a68') * (1 + fine * .2)[..., None], gone * .85), fine * .16 - gone * .7, .9 + fine * .05, 2.4)


def windows():
    """8 windows seen from the street: 4 x 2"""
    im = Image.new('RGB', (1024, 512))
    d = ImageDraw.Draw(im)
    R = np.random.default_rng(3)
    for i in range(8):
        x, y = i % 4 * 256, i // 4 * 256
        base = [(255, 206, 140), (255, 190, 110), (205, 225, 255), (255, 214, 160), (250, 180, 120), (255, 224, 186), (180, 210, 255), (255, 196, 128)][i]
        for r in range(256):                       # light comes from a lamp under the ceiling
            k = .42 + .58 * np.exp(-((r - 70) / 90) ** 2)
            d.line((x, y + r, x + 255, y + r), fill=tuple(int(c * k) for c in base))
        if i in (0, 3, 5):                           # curtains
            for s in (0, 1):
                w = 56 + int(R.integers(0, 40))
                for q in range(w):
                    k = .45 + .28 * np.sin(q * .42 + i) + .1
                    c = [(150, 60, 50), (0, 0, 0), (0, 0, 0), (170, 150, 120), 0, (90, 110, 130)][i]
                    px = x + (q if s == 0 else 255 - q)
                    d.line((px, y, px, y + 255), fill=tuple(int(v * (k + .3)) for v in c))
        if i in (1, 6):                              # blinds
            for r in range(0, 256 if i == 1 else 150, 9):
                d.rectangle((x, y + r, x + 255, y + r + 6), fill=tuple(int(c * (.55 if r % 18 else .5)) for c in base))
        if i in (2, 4, 7):                           # things inside: shelf, plant, somebody
            d.rectangle((x + 20, y + 150, x + 110, y + 156), fill=(50, 34, 26))
            for q in range(7):
                h = int(R.integers(18, 40))
                d.rectangle((x + 24 + q * 12, y + 150 - h, x + 33 + q * 12, y + 150), fill=tuple(int(v) for v in R.integers(40, 150, 3)))
            if i == 4:
                d.ellipse((x + 160, y + 92, x + 204, y + 146), fill=(28, 20, 20))
                d.rounded_rectangle((x + 138, y + 146, x + 226, y + 262), 30, fill=(34, 24, 26))
            else:
                for q in range(9):
                    a = -2.7 + q * .28
                    d.line((x + 180, y + 220, x + 180 + 80 * np.cos(a), y + 220 + 90 * np.sin(a)), fill=(30, 52, 28), width=9)
                d.rectangle((x + 160, y + 214, x + 200, y + 256), fill=(90, 50, 34))
    im = im.filter(ImageFilter.GaussianBlur(1.6))
    im.save(os.path.join(OUT, 'windows.webp'), quality=80, method=6)


def fence():
    """chain link: one mesh with see-through holes"""
    n = 128
    y, x = np.mgrid[0:n * 4, 0:n * 4] / (n * 4)
    a = np.abs(((x + y) * 4 + .5) % 1 - .5)
    b = np.abs(((x - y) * 4 + .5) % 1 - .5)
    w = np.minimum(a, b)
    al = 1 - step(.055, .1, w)
    c = np.ones((*w.shape, 3)) * (.45 + .5 * (1 - w / .1).clip(0, 1))[..., None]
    im = Image.fromarray((np.dstack([c, al]) * 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS)
    im.save(os.path.join(OUT, 'fence.webp'), quality=85, method=6)


def font(n, s):
    return ImageFont.truetype(os.path.join(FONTS, n + '.ttf'), s)


def decals():
    """Graffiti, posters and street paint: 4 x 4 cells of 512 x 512, see DECAL in kit.py"""
    im = Image.new('RGBA', (2048, 2048), (0, 0, 0, 0))

    def cell(i, fn):
        c = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
        fn(c, ImageDraw.Draw(c))
        im.paste(c, (i % 4 * 512, i // 4 * 512))

    def tag(txt, fill, line, size, f='sedg', rot=8, fade=None):
        def fn(c, d):
            t = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
            q = ImageDraw.Draw(t)
            q.multiline_text((256, 256), txt, font=font(f, size), fill=fill, anchor='mm', align='center', stroke_width=12, stroke_fill=line, spacing=0)
            if fade:                                 # second colour from below
                g = Image.linear_gradient('L').resize((512, 512))
                m = Image.new('L', (512, 512), 0)
                ImageDraw.Draw(m).multiline_text((256, 256), txt, font=font(f, size), fill=255, anchor='mm', align='center', spacing=0)
                t.paste(Image.new('RGBA', (512, 512), fade), (0, 0), Image.fromarray((np.asarray(g) / 255. * np.asarray(m)).astype(np.uint8)))
            glow = Image.new('RGBA', (512, 512), line)
            glow.putalpha(t.getchannel('A').filter(ImageFilter.GaussianBlur(7)).point(lambda v: v * .5))
            t = Image.alpha_composite(glow, t)
            q = ImageDraw.Draw(t)
            for _ in range(5):                       # paint that ran down
                x, y = int(rng.integers(110, 400)), int(rng.integers(270, 320))
                q.line((x, y, x, y + int(rng.integers(30, 110))), fill=line, width=4)
            c.alpha_composite(t.rotate(rot, Image.BICUBIC))
        return fn

    def poster(bg, big, small, ink, bar):
        def fn(c, d):
            d.rectangle((70, 10, 442, 502), fill=bg)
            d.rectangle((70, 380, 442, 430), fill=bar)
            s = 190
            while d.multiline_textbbox((0, 0), big, font=font('big', s), spacing=-10)[2] > 330:
                s -= 6
            d.multiline_text((256, 200), big, font=font('big', s), fill=ink, anchor='mm', align='center', spacing=-10)
            d.text((256, 405), small, font=font('big', 38), fill=bg, anchor='mm')
            d.text((256, 465), 'NO GLOVES  NO EXCUSES', font=font('big', 27), fill=ink, anchor='mm')
            a = np.asarray(c).astype(float)          # old paper
            w = (1 + noise(2, 60, .8) * .1)[..., None]
            tear = noise(2, 40, 1.0) > (.95 + 2.2 * np.minimum(np.minimum(X - .13, .87 - X), np.minimum(Y, 1 - Y)))
            a[..., :3] *= w
            a[..., 3] *= ~tear
            c.paste(Image.fromarray(a.clip(0, 255).astype(np.uint8)))
        return fn

    cell(0, tag('Knuckle\nCity', (244, 70, 52), (24, 20, 26), 138, fade=(255, 190, 60, 255)))
    cell(1, tag('NICO', (70, 190, 220), (18, 22, 40), 220, fade=(180, 90, 220, 255), rot=5))
    cell(2, tag('no\nmayor', (240, 238, 230), (150, 30, 34), 170, rot=-6))
    cell(3, tag('RING\nRATS', (120, 220, 90), (18, 40, 24), 185, fade=(250, 230, 80, 255), rot=4))
    cell(4, poster((233, 222, 196), 'FIGHT\nNIGHT', 'FRIDAY  UNDER THE BRIDGE', (30, 26, 28), (190, 40, 36)))
    cell(5, poster((28, 40, 66), 'YARA\nLIVE', 'NIGHT MARKET  STAGE 2', (246, 200, 70), (30, 160, 150)))
    cell(6, poster((206, 58, 44), 'VOTE\nMAYOR', 'ORDER FOR EVERY CORNER', (245, 236, 220), (40, 30, 34)))
    cell(7, poster((220, 214, 200), 'LOST\nCAT', 'ANSWERS TO UPPERCUT', (44, 60, 70), (44, 60, 70)))

    def sign(txt, bg, ink, box=(6, 146, 506, 366), size=150, f='big', rad=16, rim=None):
        def fn(c, d):
            d.rounded_rectangle(box, rad, fill=bg, outline=rim or ink, width=8)
            s = size
            while d.textlength(txt, font=font(f, s)) > box[2] - box[0] - 40:
                s -= 4
            d.text(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), txt, font=font(f, s), fill=ink, anchor='mm')
        return fn
    cell(8, sign('HARBOUR ST', (24, 82, 160), (240, 240, 240)))
    cell(9, sign('PIER 9', (232, 176, 40), (26, 26, 28), size=190))
    cell(10, sign('NOODLES', (250, 236, 208), (186, 34, 30), size=170))
    cell(11, sign('NO FIGHTING', (240, 240, 236), (190, 34, 34), size=130, rim=(190, 34, 34)))
    cell(12, tag('KC', (235, 232, 225), (40, 40, 46), 330, rot=0))
    cell(13, tag('2 rounds\nno mercy', (250, 160, 190), (60, 20, 50), 125, rot=7))
    cell(14, sign('FRESH FISH', (236, 244, 246), (18, 96, 128), size=140))
    cell(15, sign('EXIT', (20, 120, 70), (240, 250, 240), box=(96, 176, 416, 336), size=150))
    im.resize((1536, 1536), Image.LANCZOS).save(os.path.join(OUT, 'decals.webp'), quality=82, method=6)


ALL = dict(asphalt=asphalt, concrete=concrete, brick=brick, tile=tile, slab=slab, metal=metal, corr=corr, wood=wood, plaster=plaster, windows=windows, fence=fence, decals=decals)
os.makedirs(OUT, exist_ok=True)
for k in sys.argv[1:] or ALL:
    ALL[k]()
