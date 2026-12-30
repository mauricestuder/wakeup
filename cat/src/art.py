"""Draws every frame of the cat and writes frames.h, cat.ico and preview sheets.
Usage: python3 art.py [preview_dir]"""
import sys, os
import numpy as np
from PIL import Image

W, H = 52, 44
PAL = {'.':(0,0,0,0),'O':(52,53,66,255),'D':(206,108,40,255),'M':(240,152,66,255),
 'L':(253,192,116,255),'W':(255,241,220,255),'P':(243,160,176,255),'B':(240,122,100,255),'Q':(92,48,34,255),
 'E':(30,30,42,255),'G':(150,212,120,255),'H':(255,255,255,255),'T':(176,72,96,255),
 'R':(240,84,112,255),'Z':(150,190,240,255),
 # spinner
 'V':(124,84,200,255),'v':(88,56,152,255),'U':(160,124,232,255),'Y':(255,208,72,255),
 'C':(96,214,240,255),'c':(48,140,190,255),'S':(206,214,226,255),
 'K':(255,112,160,255),'k':(204,72,124,255),'y':(214,156,40,255),
   '_':(0,0,0,1)}            # looks empty but still catches clicks
FAT = 1                     # 1 chubby, 0 slim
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


# ---- the cat, seen from the side, facing left (the program mirrors him) ----
def ear(x, y, k=0):
    """Triangle with its foot at y; k tips it back."""
    m = np.zeros((H, W), bool)
    for j in range(9):
        w = 8.2 - j*.75
        m |= (yy == int(y)-j) & (xx >= x + j*(.35+k*.4)) & (xx <= x + j*(.35+k*.4) + w)
    return m
def face(c, x, y, eyes='open', mouth='', twitch=0, extra=None):
    """Head in profile with its middle at x, y."""
    f = ear(x-7, y-3); put(c, f, 'D', 'D', 'D')                # far ear
    m = ell(x, y, 8.8, 7.6) | ell(x-6.5, y+2.8, 4, 3.4)
    n = ear(x, y-3, twitch); put(c, m | n, d=2)
    i = m & ~edge(m | n)
    c[n & shift(n, 2, 2) & shift(n, -2, 1) & (yy < y-4)] = 'P'
    c[ell(x-6.5, y+4, 5, 2.6) & i] = 'W'
    for k in (0, 3): c[(yy == y+k) & (xx > x+4) & (xx < x+8) & i] = 'D'          # cheek stripes
    c[(xx == x-1) & (yy < y-4) & i] = 'D'; c[(xx == x-3) & (yy < y-4) & i] = 'D'
    c[y+3, x-1:x+2] = 'B'
    px(c, x-10, y+1, ['PP','PT'])
    if eyes == 'open': px(c, x-5, y-3, [' EE ','EHEG','EEEG',' EE '])
    elif eyes == 'half': px(c, x-5, y-2, ['OOOO','EHEG',' EE '])
    elif eyes == 'shut': px(c, x-5, y-1, ['O  O',' OO '])
    else: px(c, x-5, y-2, [' OO ','O  O'])
    if mouth == 'yawn': px(c, x-9, y+3, ['OOOO','OTTTO','OPPTO',' OOO '])
    elif mouth == 'lick': px(c, x-8, y+4, ['OOO','PPO','PP '])
    else: px(c, x-8, y+4, ['O O',' O '])
def leg(x0, y0, x1, y1, r=2.5): return stroke([(x0, y0), (x1, y1-1.6)], r) | (ell(x1-.8, y1-1.4, 3.3, 2) & GROUND)
def paws(c, m, feet):
    """White socks."""
    e = edge(c != '.')
    for x, y in feet: c[ell(x-.8, y-1, 3.4, 2.2) & m & ~edge(m)] = 'W'
def far(c, legs):
    for l in legs: m = leg(*l) & GROUND; put(c, m, 'D', 'D', 'D'); 
def tail(c, pts, r=2.3):
    m = stroke(pts, r) & GROUND; put(c, m, d=1)
    x, y = pts[-1]; c[ell(x, y, 2.6, 2.6) & m & ~edge(m)] = 'W'
    for a, b in zip(pts, pts[1:]): c[ell((a[0]+b[0])/2, (a[1]+b[1])/2, 1, 2.4) & m & ~edge(m)] = 'D'
def torso(c, m, legs=(), stripes=(), belly=None):
    """Body and near legs as one shape."""
    a = m.copy()
    for l in legs: a |= leg(*l) & GROUND
    put(c, a)
    i = a & ~edge(a)
    if belly is not None: c[belly & i] = 'W'
    for x, n in stripes:
        col = np.where(m[:, x])[0]
        if len(col):
            for k in range(1, n+1): c[col[0]+k, x + k//3: x + k//3 + 2] = 'D'
    paws(c, a, [(l[2], l[3]) for l in legs])
def new(): return np.full((H, W), '.', dtype='<U1')
def finish(c): c[c == 'O'] = 'Q'; return c
TAILUP = [(42,27),(47,23),(47.5,17),(45,12)]
def stand(feet=None, dy=0, t=0, **k):
    """feet: (dx, lift) for near back, near front, far back, far front."""
    c = new(); f = feet or [(0,0)]*4; b = 8.8 if FAT else 6.4; w = 0 if FAT else 1
    far(c, [(38-w, 32+dy, 34.5+f[2][0], 43-f[2][1]), (20+w, 32+dy, 23+f[3][0], 43-f[3][1])])
    tail(c, [(42,27+dy),(47,23+dy),(47.5+t*.5,17+dy),(45+t*2,12+dy)])
    body = ell(28.5, 29.5+dy, 15.5-w, b) | ell(37, 29+dy, 7.6-w, b-.2) | ell(18, 27+dy, 7, 7-w)
    torso(c, body, [(38-w, 33+dy, 39+f[0][0], 43-f[0][1]), (18+w, 33+dy, 18+f[1][0], 43-f[1][1])],
          [(25,5),(30,6),(35,5)], ell(27, 38+dy, 9, 3))
    face(c, 12, 19+dy, **k); return finish(c)
def walk(i):
    f = []
    for ph in (0, .25, .5, .75):
        p = (i/8 + ph) % 1
        f.append((-5 + 10*p/.6, 0) if p < .6 else (5 - 10*(p-.6)/.4, 3.2*np.sin(np.pi*(p-.6)/.4)))
    return stand(f, dy=[0,-1,-1,0,0,-1,-1,0][i], t=[-1,-1,0,1,1,1,0,-1][i])
def sit(t=0, lick=0, **k):
    c = new(); w = 0 if FAT else 2
    tail(c, [[(38,41),(45,41),(49,38)], [(38,41),(45,40),(48,34)], [(38,41),(46,41),(50,41)]][t])
    far(c, [(21, 32, 22, 43)])
    body = ell(31, 35, 11.6-w, 9.4-w*.4) | stroke([(29,32),(20,25)], 8-w*.7)
    torso(c, body & GROUND, [(18.5+w/2, 31, 17.5+w/2, 43)] if not lick else [], [(30,4),(34,4),(38,5)], ell(15, 30, 4, 5))
    h = ell(32, 42, 6, 2.6) & GROUND; put(c, h, 'M', 'D', 'M', d=1); c[ell(28, 42, 3, 2) & h & ~edge(h)] = 'W'   # back paw
    face(c, 14, 16+(lick and 1), **k)
    if lick:                                                  # washing a paw
        a = stroke([(18,31),(10,30),(6,25-lick)], 2.4); put(c, a, d=1); c[ell(6, 25-lick, 2.6, 2.6) & a & ~edge(a)] = 'W'
    return finish(c)
def stretch(i=0):
    c = new(); b = 1 if FAT else 0
    far(c, [(37, 30, 35, 43), (20, 37, 10, 43)])
    tail(c, [(42,25),(46,19),(46+i,13),(43+i*2,8)])
    body = ell(37, 28, 7.5+b, 7.5+b) | stroke([(36,28),(27,32),(19,36)], 5.8+b)
    torso(c, body & GROUND, [(39, 32, 39, 43), (18, 38, 7, 43)], [(27,4),(32,5),(37,5)])
    face(c, 13, 32-i, eyes='shut' if i else 'happy', mouth='yawn' if i else ''); return finish(c)
def crouch(i=0):
    c = new(); b = 1 if FAT else 0
    tail(c, [(42,33-i),(47,31),(49,26+i*4)])
    body = ell(26, 37, 15, 5.6+b) | ell(37, 34-i, 7.6, 7+b)
    torso(c, body & GROUND, [(15, 39, 11, 43), (37, 38, 35, 43)], [(25,3),(30,3),(36,4)])
    face(c, 12, 32); return finish(c)
def leap():
    c = new(); b = 1.6 if FAT else 0
    far(c, [(38, 24, 45, 33), (18, 22, 8, 29)])
    tail(c, [(42,20),(47,19),(49,15)])
    body = ell(29, 22, 15, 6.6+b); torso(c, body, [(39, 25, 48, 36), (18, 24, 5, 32)], [(25,4),(30,5),(35,4)], ell(28, 30, 8, 2.6))
    face(c, 12, 14); return finish(c)
def loaf(up=0, **k):
    c = new(); w = 0 if FAT else 2
    body = ell(29, 36.5+w/2, 17-w, 9+up-w) & GROUND; body[H-1] &= (xx[H-1] > 14) & (xx[H-1] < 44)
    torso(c, body, [], [(27,4),(32,4),(37,4)])
    tail(c, [(44,40),(37,41.4),(29,41.4)])
    p = ell(16, 41.8, 4, 2) & GROUND; put(c, p, 'W', 'L', 'W', d=1)
    face(c, 13, 27, **k); return finish(c)
def curl(up=0, z=0, mirrored=0):
    c = new(); w = 0 if FAT else 2.4
    body = ell(28.5, 35.5+w/2-up*.5, 19-w/2, 10.6+up*.7-w) & GROUND; body[H-1] &= (xx[H-1] > 12) & (xx[H-1] < 45)
    torso(c, body, [], [(26,4),(31,5),(36,5)])
    face(c, 14, 35, eyes='shut')
    tail(c, [(44,38),(38,41),(28,41.4),(18,41.4)], 2.5)
    for n, x, y, g in ((1,18,20,['ZZZ',' Z ','ZZZ']), (2,24,12,['ZZZZ','  Z ',' Z  ','ZZZZ']), (3,31,3,['ZZZZZ','   Z ','  Z  ',' Z   ','ZZZZZ'])):
        if z >= n: px(c, x, y, [l[::-1] for l in g] if mirrored else g)   # stays readable when he is mirrored
    return finish(c)
def heart(c, x, y):
    px(c, x, y, [' R R ','RHRRR','RRRRR',' RRR ','  R  ']); return c
def cat(fat):
    global FAT; FAT = fat
    d = {'WALK%d' % i: walk(i) for i in range(8)}
    d.update({
     'STAND':stand(), 'STAND_BLINK':stand(eyes='shut'), 'STAND_TAIL':stand(t=1),
     'SIT':sit(), 'SIT_BLINK':sit(eyes='shut'), 'SIT_HALF':sit(eyes='half'), 'SIT_T1':sit(1), 'SIT_T2':sit(2),
     'SIT_EAR':sit(twitch=1), 'YAWN':sit(eyes='shut', mouth='yawn'),
     'LICK1':sit(lick=1, eyes='shut', mouth='lick'), 'LICK2':sit(lick=2, eyes='shut'),
     'HAPPY1':heart(sit(eyes='happy'), 28, 8), 'HAPPY2':heart(sit(1, eyes='happy'), 30, 3),
     'STRETCH1':stretch(), 'STRETCH2':stretch(1), 'CROUCH1':crouch(), 'CROUCH2':crouch(1), 'LEAP':leap(),
     'LOAF':loaf(), 'LOAF_HALF':loaf(eyes='half'), 'LOAF_SHUT':loaf(eyes='shut'), 'LOAF_SHUT2':loaf(1, eyes='shut'),
     'LOAF_HAPPY':heart(loaf(eyes='happy'), 28, 18), 'LOAF_HAPPY2':heart(loaf(1, eyes='happy'), 30, 12),
     'CURL0':curl(0,0), 'CURL1':curl(1,1), 'CURL2':curl(0,2), 'CURL3':curl(1,3), 'CURL4':curl(1,0),
     'CURL1M':curl(1,1,1), 'CURL2M':curl(0,2,1), 'CURL3M':curl(1,3,1)})
    return d
NSPIN = 24
def spinner(k):
    """Fidget spinner with a shiny cap in the middle."""
    c = new(); cx, cy = 25.5, 22
    c[ell(cx, cy, 21.5, 21.5)] = '_'
    for i, (b, lo, hi) in enumerate((('K','k','P'), ('C','c','H'), ('Y','y','H'))):
        a = 2*np.pi*(k/NSPIN + i/3); x, y = round(cx+13.5*np.cos(a)), round(cy+13.5*np.sin(a))
        lobe = ell(x, y, 7.4, 7.4)
        put(c, stroke([(cx, cy), (x, y)], 4.4) | lobe, b, lo, b, d=1)
        c[ell(x-2, y-2, 4.2, 4.2) & ell(x, y, 6.2, 6.2)] = hi       # shine
        c[ell(x, y, 4.3, 4.3)] = 'O'; c[ell(x, y, 3.3, 3.3)] = 'S'; c[ell(x, y, 1.5, 1.5)] = lo
    put(c, ell(cx, cy, 7, 7), 'V', 'v', 'U', d=1)
    c[ell(cx, cy, 4, 4)] = 'O'; c[ell(cx, cy, 3, 3)] = 'S'; c[20, 24:26] = 'H'
    return c
LOOKS = [cat(1), cat(0)]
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
        s = ''.join(chr(48+KEYS.index(v)) for v in c.flat)
        f.write('/*%s*/\n' % n + '\n'.join('"%s"' % s[i:i+W] for i in range(0, len(s), W)) + ',\n')
    f.write('};\n')
ic = img(F['SIT']).crop((3, 1, 47, 44)); q = Image.new('RGBA', (44, 44)); q.paste(ic)
ims = [q.resize((s, s), Image.NEAREST if s > 48 else Image.LANCZOS) for s in (256, 64, 48, 32, 16)]
ims[0].save(here+'/cat.ico', append_images=ims[1:], sizes=[i.size for i in ims])
if len(sys.argv) > 1:
    A = [c for l in LOOKS for c in l.values()] + SPIN[:6]
    S, n = 3, 9; rows = -(-len(A)//n)
    sh = Image.new('RGB', (n*W*S, rows*(H*S+8)), (70, 120, 150))
    for i, c in enumerate(A):
        im = img(c).resize((W*S, H*S), Image.NEAREST); sh.paste(im, (i%n*W*S, i//n*(H*S+8)), im)
    sh.save(sys.argv[1]+'/sheet.png')
    pv = Image.new('RGB', (4*W*8, H*8), (70, 120, 150))
    for i, c in enumerate((LOOKS[0]['WALK1'], LOOKS[0]['LICK1'], LOOKS[0]['STRETCH2'], LOOKS[0]['CURL2'])):
        im = img(c).resize((W*8, H*8), Image.NEAREST); pv.paste(im, (i*W*8, 0), im)
    pv.save(sys.argv[1]+'/preview.png')
