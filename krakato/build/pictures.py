# From the raw pictures (build/pictures.cjs) to img/: the postcards in colour and as an ink sketch, the heads, the icon.   python3 build/pictures.py <folder>
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img'); PAPER, INK = np.array([250., 244, 232]), np.array([26., 22, 19])
for n in ('ring', 'temple'):
    if not os.path.exists(f'{src}/{n}.png'): continue
    im = Image.open(f'{src}/{n}.png').convert('RGB'); im.save(f'{out}/{n}.webp', quality=84, method=6); a = np.asarray(im).astype(float); g = a @ [.3, .59, .11]
    # lines: darker than everything close by. Edges between two colours: a thinner line. Dark places: pencil strokes
    line = nd.grey_closing(g, size=(11, 11)) - g; line = np.clip((line - 9) / 30, 0, 1); s = nd.gaussian_filter(a, (1.1, 1.1, 0)); e = np.sqrt(sum(nd.sobel(s[..., c], 0) ** 2 + nd.sobel(s[..., c], 1) ** 2 for c in range(3))); e = np.clip((e - 60) / 170, 0, .75)
    h, w = g.shape; y, x = np.mgrid[:h, :w]; R = np.random.default_rng(4); j = nd.gaussian_filter(R.normal(size=(h, w)), 14) * 60; soft = nd.gaussian_filter(g, 5); base = np.percentile(soft, 60); hat = np.clip(1.4 - np.abs(((x + y * .9 + j) % 9) - 4.5) * .9, 0, 1) * np.clip((base - soft) / 60, 0, 1) * .5 * (nd.gaussian_filter(R.normal(size=(h, w)), 2) * 5 + 1).clip(.3, 1)
    k = np.clip(np.maximum(np.maximum(line, e), hat), 0, 1)[..., None]; Image.fromarray((PAPER * (1 - k) + INK * k).astype('uint8')).save(f'{out}/{n}-ink.webp', quality=80, method=6)
for w in ('quibbo', 'glubbok'):
    for q in ('ok', 'hurt', 'tired', 'win'):
        Image.open(f'{src}/{w}-{q}.png').save(f'{out}/{w}-{q}.webp', quality=88, method=6)
ic = Image.new('RGBA', (280, 280), (0, 0, 0, 0)); d = Image.open(f'{src}/quibbo-ok.png'); ic.alpha_composite(d); ic.resize((64, 64), Image.LANCZOS).save(f'{out}/icon.png')
print({f: os.path.getsize(f'{out}/{f}') // 1024 for f in sorted(os.listdir(out))})
