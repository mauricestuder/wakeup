"""Draws every frame of the cat and writes frames.h, cat.ico and preview sheets.
Usage: python3 art.py [preview_dir]"""
import sys, os
import numpy as np
from PIL import Image

W, H = 52, 44
PAL = {'.':(0,0,0,0),'O':(52,53,66,255),'D':(108,112,130,255),'M':(143,148,166,255),
 'L':(174,179,194,255),'W':(232,234,240,255),'P':(243,160,176,255),'B':(196,150,166,255),
 'E':(30,30,42,255),'G':(150,212,120,255),'H':(255,255,255,255),'T':(176,72,96,255),
 'R':(240,84,112,255),'Z':(150,190,240,255),
 # battle outfit and spinner
 'V':(124,84,200,255),'v':(88,56,152,255),'U':(160,124,232,255),'Y':(255,208,72,255),
 'C':(96,214,240,255),'c':(48,140,190,255),'N':(150,100,64,255),'S':(206,214,226,255),
 'K':(255,112,160,255),'k':(204,72,124,255),'y':(214,156,40,255),
 '_':(0,0,0,1)}            # looks empty but still catches clicks
LOOK = 'chubby'             # chubby, slim or battle
KEYS = list(PAL)
yy, xx = np.mgrid[0:H, 0:W]

def ell(cx, cy, rx, ry): return ((xx-cx)/rx)**2 + ((yy-cy)/ry)**2 <= 1
def shift(m, dx, dy):
    r = np.zeros_like(m)
    r[max(dy,0):H+min(dy,0), max(dx,0):W+min(dx,0)] = m[max(-dy,0):H+min(-dy,0), max(-dx,0):W+min(-dx,0)]
    return r
def edge(m):
    return m & ~(shift(m,1,0)&shift(m,-1,0)&shift(m,0,1)&shift(m,0,-1))
def put(c, m, base='M', lo='D', hi='L', flat=False, d=2):
    """Fill a shape, shade bottom right, light top left, outline."""
    c[m] = base
    if not flat:
        c[m & ~shift(m, d, d+1)] = hi
        c[m & ~shift(m, -d, -d-1)] = lo
    c[edge(m)] = 'O'
def px(c, x, y, rows):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != ' ' and 0 <= y+j < H and 0 <= x+i < W: c[y+j, x+i] = ch
def tri(x0, y0, rows):
    m = np.zeros((H, W), bool)
    for j, (a, b) in enumerate(rows): m[y0+j, x0+a:x0+b+1] = True
    return m
def stroke(pts, r):
    """Thick line through points, drawn as overlapping discs."""
    m = np.zeros((H, W), bool)
    for (x0,y0),(x1,y1) in zip(pts, pts[1:]):
        for t in np.linspace(0, 1, 14): m |= ell(x0+(x1-x0)*t, y0+(y1-y0)*t, r, r)
    return m
GROUND = yy <= H-1

def goggles(c, m, y, cx, s=1):
    """Strap round the head with two lenses pushed up on the forehead."""
    c[(yy >= y) & (yy <= y+1) & m & ~edge(m)] = 'v'
    for d in (-1, 1):
        x = int(cx + .5 + d*4*s) - (3 if s == 1 else 2)
        px(c, x, y-1, ['YYYYYY','YHCCCY','YCCCcY','YYYYYY'] if s == 1 else ['YYYY','YHcY','YYYY'])
def pickaxe(c):
    h = stroke([(9.5,34),(5,12)], 2.1); put(c, h, 'N', 'N', 'N')
    px(c, 0, 8, ['   OOOOO   ',' OOSSSSSOO ','OSSSSSSSSSO','OSSOOOOOSSO','OSO     OSO','OO       OO'])
def vest(c, b, band=None):
    """Recolour the fur of a body shape into a padded vest."""
    m = b & ~edge(b) & (band if band is not None else (yy < 40))
    for a, z in (('M','V'),('L','U'),('D','v'),('W','V')): c[m & (c == a)] = z
    if band is None: c[m & (yy == 39)] = 'Y'
EARL = [(3,4),(2,5),(2,6),(1,7),(1,8),(0,9),(0,10),(0,11)]
def head(c, cy, eyes='open', mouth='smile', ear=0, look=0):
    cx = 23.5
    slim = LOOK == 'slim'; m = ell(cx, cy, 13.4 if slim else 15.4, 9.9 if slim else 10.2)
    ey = int(cy)-13
    ex = 11 if slim else 10; l = tri(ex, ey, EARL)
    r = l[:, ::-1]; r = shift(r, 47-51, 0)
    if ear: r = shift(r, 1, 1)
    m = m | l | r
    put(c, m)
    for s, dx, dy in ((0,0,0), (1, ear, ear)):              # pink inner ears
        for j, (a, b) in enumerate([(3,4),(3,5),(3,5),(2,5)]):
            for x in range(a, b+1):
                X = ex+x if not s else 47-(ex+x)
                c[ey+3+j+dy, X+dx] = 'P'
    y = int(cy)
    for x in (20, 23, 24, 27): c[y-8:y-5, x] = 'D'          # forehead stripes
    c[y-5, 23:25] = 'D'
    for s in ((12, 34) if slim else (10, 36)):                                       # cheek stripes
        c[y+1, s-1:s+1] = 'D'; c[y+3, s-1:s+1] = 'D'
    mz = ell(cx, y+5.4, 5.6, 3.3) & (m & ~edge(m)); c[mz] = 'W'
    for x in (12, 33):
        c[y+4, x:x+3] = 'B'                                  # blush
    if LOOK == 'battle': goggles(c, m, y-8, 23.5)
    if eyes == 'open':
        for x in (14, 28):
            px(c, x, y-3, [' OOOO ','OGEEGO','OEEEEO','OEEEEO','OGEEGO',' OGGO '])
            hx = x+1 if look <= 0 else x+3
            if look:
                px(c, x, y-3, [' OOOO ','OGGGGO','OGGGGO','OGGGGO','OGGGGO',' OGGO '])
                px(c, x+(1 if look < 0 else 2), y-2, ['EEE','EEE','EEE','EEE'])
                hx = x+(1 if look < 0 else 2); c[y-2, hx+1] = 'H'; c[y-1, hx] = 'H'
            c[y-2, hx] = 'H'; 
            if not look: c[y-2, hx+1] = 'H'; c[y-1, hx] = 'H'; c[y+1, hx+3] = 'H'
    elif eyes == 'half':
        for x in (14, 28): px(c, x, y-1, ['      ',' OOOO ','OHEEEO',' OGGO '])
    elif eyes == 'shut':
        for x in (14, 28): px(c, x, y, ['O    O',' OOOO '])
    elif eyes == 'happy':
        for x in (14, 28): px(c, x, y-1, [' OOOO ','OO  OO','O    O'])
    px(c, 23, y+3, ['TT']); px(c, 22, y+3, ['P']); px(c, 25, y+3, ['P']); c[y+3,22:26]='P'; c[y+4,23:25]='T'
    if mouth == 'smile': px(c, 21, y+5, ['O OO O',' O  O '])
    else: px(c, 21, y+5, [' OOOO ','OTTTTO','OPPPPO',' OPPO '] if mouth == 'yawn' else [' OOOO ',' OTTO ','  OO  '])

TAILS = [[(35,40),(43,40),(47,36),(46,31)], [(35,40),(43,40),(48,37),(48.5,32)], [(35,40),(43,40),(47,36),(44,31)]]
def tail(c, k):
    m = stroke(TAILS[k], 2.7) & GROUND
    put(c, m, d=1)
    x, y = TAILS[k][-1]
    c[ell(x, y, 2.6, 2.4) & m & ~edge(m)] = 'W'
    for i in (0.35, 0.75):
        a, b = TAILS[k][1], TAILS[k][2]
        X, Y = a[0]+(b[0]-a[0])*i, a[1]+(b[1]-a[1])*i
        c[ell(X, Y, 1, 2) & m & ~edge(m)] = 'D'

def new(): return np.full((H, W), '.', dtype='<U1')
def sit(t=0, **k):
    c = new(); slim = LOOK == 'slim'; tail(c, t)
    if LOOK == 'battle': pickaxe(c)
    b = (ell(23.5, 34, 12.4, 12.4) if slim else ell(23.5, 34.5, 17.2, 11.6)) & GROUND
    b[H-1] &= (xx[H-1] > (12 if slim else 9)) & (xx[H-1] < (35 if slim else 38))
    put(c, b)
    c[ell(23.5, 32.5, 6 if slim else 8.4, 7) & b] = 'L'; c[ell(23.5, 31.5, 4.4 if slim else 6.4, 5.6) & b] = 'W'
    for y in (31, 34, 37): a = 13 if slim else 8; c[y, a:a+3] = 'D'; c[y, 45-a:48-a] = 'D'
    if LOOK == 'battle':
        vest(c, b); c[30:39, 23:25] = 'Y'
        for x in (12, 30): px(c, x, 33, ['vvvvvv','vUUUUv','vvvvvv'])
        px(c, 32, 29, [' Y ','YYY','Y Y'])
    for x in ((18.5, 28.5) if slim else (17.5, 29.5)):       # front paws
        p = ell(x, 41, 4.6, 3.1) & GROUND; put(c, p, 'W', 'L', 'W', d=1)
        c[42, int(x)] = 'O'; c[42, int(x)+2] = 'O'
        c[H-1, int(x-2):int(x+4)] = 'O'
    head(c, 19, **k); return c
def loaf(up=0, **k):
    c = new()
    slim = LOOK == 'slim'; n = 4 if slim else 0
    b = ell(23.5, 36.5, 20.4-n, 9+up) & GROUND; b[H-1] &= (xx[H-1] > 6+n) & (xx[H-1] < 41-n)
    put(c, b)
    for x in (6+n, 9+n): c[34:38, x] = 'D'; c[34:38, 47-x] = 'D'
    if LOOK == 'battle': vest(c, b)
    for x in (17.5, 29.5):
        p = ell(x, 41.6, 4.6, 2.6) & GROUND; put(c, p, 'W', 'L', 'W', d=1)
        c[H-1, int(x-2):int(x+4)] = 'O'
    head(c, 27, **k); return c
def curl(up=0, z=0):
    c = new()
    b = (ell(28, 36.5-up*.5, 19, 9+up*.7) if LOOK == 'slim' else ell(28, 35-up*.5, 19, 11.4+up*.7)) & GROUND; b[H-1] &= (xx[H-1] > 9) & (xx[H-1] < 45)
    put(c, b)
    top = 24-up
    for x in (26, 31, 36):                                   # back stripes
        for i in range(5):
            X = x + (i > 2)
            Y = int(np.argmax(b[:, X]))+1+i; c[Y, X:X+2] = 'D'
    if LOOK == 'battle':
        vest(c, b, (xx > 20) & (xx < 39)); e = b & ~edge(b) & ((xx == 38) | (xx == 37)); c[e] = 'Y'
        px(c, 30, 31, [' Y ','YYY','Y Y'])
    t = stroke([(43,38),(38,41),(30,41.6),(22,41.6)], 2.9) & GROUND   # tail wrapped round
    put(c, t, d=1); c[(xx < 23) & t & ~edge(t)] = 'W'
    for x in (29, 34, 39): c[ell(x, 41, 1, 3) & t & ~edge(t)] = 'D'
    hm = ell(13.5, 35, 11.6, 8.4) & GROUND
    l = tri(3, 24, EARL); r = shift(tri(3, 24, EARL)[:, ::-1], 3+20+3-(W-1)+0, 0)
    hm |= l | r; hm[H-1] = False
    put(c, hm)
    for j, (a, b2) in enumerate([(3,4),(3,5),(3,5),(2,5)]):
        for x in range(a, b2+1): c[27+j, 3+x] = 'P'; c[27+j, 23-x] = 'P'
    for x in (10, 13, 16): c[28:31, x] = 'D'
    if LOOK == 'battle': goggles(c, hm, 30, 13, .75)
    c[ell(13, 39, 4.6, 2.6) & hm & ~edge(hm)] = 'W'
    px(c, 6, 35, ['O   O',' OOO ']); px(c, 16, 35, ['O   O',' OOO '])
    c[38, 5:7] = 'B'; c[38, 20:22] = 'B'
    c[37, 12:15] = 'P'; c[38, 13] = 'T'; px(c, 11, 39, ['O O O',' O O '])
    if z >= 1: px(c, 20, 17, ['ZZZ',' Z ','ZZZ'])
    if z >= 2: px(c, 26, 10, ['ZZZZ','  Z ',' Z  ','ZZZZ'])
    if z >= 3: px(c, 33, 2, ['ZZZZZ','   Z ','  Z  ',' Z   ','ZZZZZ'])
    return c
def heart(c, x, y):
    px(c, x, y, [' R R ','RHRRR','RRRRR',' RRR ','  R  ']); return c

def cat(look):
    global LOOK; LOOK = look
    return {
     'SIT':sit(), 'SIT_T1':sit(1), 'SIT_T2':sit(2), 'BLINK':sit(eyes='shut'), 'HALF':sit(eyes='half'),
     'EAR':sit(ear=1), 'LEFT':sit(look=-1), 'RIGHT':sit(look=1), 'YAWN1':sit(eyes='half', mouth='small'),
     'YAWN2':sit(eyes='shut', mouth='yawn'), 'HAPPY1':heart(sit(eyes='happy'), 41, 12),
     'HAPPY2':heart(sit(1, eyes='happy'), 43, 7), 'LOAF':loaf(eyes='open'), 'LOAF_HALF':loaf(eyes='half'),
     'LOAF_SHUT':loaf(eyes='shut'), 'LOAF_SHUT2':loaf(1, eyes='shut'),
     'LOAF_HAPPY':heart(loaf(eyes='happy'), 43, 17), 'LOAF_HAPPY2':heart(loaf(1, eyes='happy'), 44, 12),
     'CURL0':curl(0,0), 'CURL1':curl(1,1), 'CURL2':curl(0,2), 'CURL3':curl(1,3), 'CURL4':curl(1,0),
    }

NSPIN = 24
def spinner(k):
    """Fidget spinner; the little cat in the middle never turns."""
    c = new(); cx, cy = 25.5, 22
    c[ell(cx, cy, 21.5, 21.5)] = '_'
    for i, (b, lo, hi) in enumerate((('K','k','P'), ('C','c','H'), ('Y','y','H'))):
        a = 2*np.pi*(k/NSPIN + i/3); x, y = round(cx+13.5*np.cos(a)), round(cy+13.5*np.sin(a))
        lobe = ell(x, y, 7.4, 7.4)
        put(c, stroke([(cx, cy), (x, y)], 4.4) | lobe, b, lo, b, d=1)
        c[ell(x-2, y-2, 4.2, 4.2) & ell(x, y, 6.2, 6.2)] = hi       # shine
        c[ell(x, y, 4.3, 4.3)] = 'O'; c[ell(x, y, 3.3, 3.3)] = 'S'; c[ell(x, y, 1.5, 1.5)] = lo
    e = tri(16, 11, [(1,2),(0,3),(0,4),(0,5),(0,6),(0,7),(0,8)])
    put(c, ell(cx, cy+1.5, 10, 7.6) | e | shift(e[:, ::-1], 0, 0), d=1)
    for x in (17, 32): px(c, x, 13, ['P ','PP','PP'] if x == 17 else [' P','PP','PP'])
    c[ell(cx, 26, 4.6, 2.4)] = 'W'
    for x in (19, 29): px(c, x, 20, [' EE ','EHEE','EEEE',' EE '])
    px(c, 24, 25, ['PTTP']); px(c, 23, 26, ['O OO O',' O  O '])
    c[25, 17:20] = 'B'; c[25, 32:35] = 'B'
    return c
LOOKS = [cat(l) for l in ('chubby', 'slim', 'battle')]
F = LOOKS[0]
SPIN = [spinner(k) for k in range(NSPIN)]
def img(c): 
    a = np.zeros((H, W, 4), np.uint8)
    for k, v in PAL.items(): a[c == k] = v
    return Image.fromarray(a, 'RGBA')

here = os.path.dirname(os.path.abspath(__file__))
with open(here+'/frames.h', 'w') as f:
    f.write('/* Generated by art.py, do not edit. */\n#define FW %d\n#define FH %d\n' % (W, H))
    f.write('static const unsigned PAL[]={%s};\n' % ','.join('0x%02X%02X%02X%02Xu' % (v[3],v[0],v[1],v[2]) for v in PAL.values()))
    f.write('enum{%s,NCAT};\n#define NLOOKS %d\n#define NSPIN %d\n' % (','.join('F_'+n for n in F), len(LOOKS), NSPIN))
    f.write('/* all cat frames for each look, then the spinner */\n')
    f.write('static const char *const FRAMES[]={\n')
    for n, c in [x for l in LOOKS for x in l.items()] + [('SPIN', c) for c in SPIN]:
        s = ''.join(chr(97+KEYS.index(v)) for v in c.flat)
        f.write('/*%s*/\n' % n + '\n'.join('"%s"' % s[i:i+W] for i in range(0, len(s), W)) + ',\n')
    f.write('};\n')
ic = img(F['SIT']).crop((7, 5, 41, 39)); q = Image.new('RGBA', (34, 34)); q.paste(ic)
ims = [q.resize((s, s), Image.NEAREST if s > 48 else Image.LANCZOS) for s in (256, 64, 48, 32, 16)]
ims[0].save(here+'/cat.ico', append_images=ims[1:], sizes=[i.size for i in ims])
if len(sys.argv) > 1:
    A = [c for l in LOOKS[1:] for c in l.values()] + SPIN[:6]
    S, n = 3, 9; rows = -(-len(A)//n)
    sh = Image.new('RGB', (n*W*S, rows*(H*S+8)), (70, 120, 150))
    for i, c in enumerate(A):
        im = img(c).resize((W*S, H*S), Image.NEAREST); sh.paste(im, (i%n*W*S, i//n*(H*S+8)), im)
    sh.save(sys.argv[1]+'/sheet.png')
    pv = Image.new('RGB', (4*W*8, H*8), (70, 120, 150))
    for i, c in enumerate((LOOKS[0]['SIT'], LOOKS[1]['SIT'], LOOKS[2]['SIT'], SPIN[2])):
        im = img(c).resize((W*8, H*8), Image.NEAREST); pv.paste(im, (i*W*8, 0), im)
    pv.save(sys.argv[1]+'/preview.png')
