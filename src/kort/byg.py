"""Bygger satellitkortene i assets/. Se ../KORT.md.

  python3 src/kort/byg.py naer                 kun nærbillederne (områderne i OMRÅDER)
  python3 src/kort/byg.py alt                  det hele (ca. 10 minutter og 25 GB i lageret)
  ... --lager /sti      hvor de hentede filer gemmes (ellers ~/.verdensoverblik-kort)

Kræver Python 3 med numpy, opencv-python og Pillow, og node til landegrænserne.
Trin n har 2*2^n x 2^n fliser på 1024 x 1024 i pladekarré. Trin 4 er 1,2 km pr. pixel, trin 9 er 38 m."""
import argparse, concurrent.futures as cf, json, math, os, subprocess, threading, time, urllib.error, urllib.request
import cv2, numpy as np
from PIL import Image

SIDE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
UD = os.path.join(SIDE, 'assets')
Image.MAX_IMAGE_PIXELS = None

# Steder, der altid skal være skarpe uden internet: (trin, vest, syd, øst, nord)
OMRÅDER = [
    (5, 7.6, 54.4, 15.3, 57.9), (6, 7.6, 54.4, 15.3, 57.9), (7, 7.9, 54.5, 12.9, 57.85),      # Danmark
    (8, 10.85, 54.9, 12.75, 56.2), (9, 11.75, 55.52, 12.68, 56.18),                           # Sjælland, Nordsjælland
    (5, 33.8, 29.2, 37.2, 34.9), (6, 33.8, 29.2, 37.2, 34.9), (7, 34.0, 30.9, 36.7, 34.75),   # Levanten
    (8, 34.15, 31.15, 35.65, 32.65),                                                          # Gaza og Vestbredden
]
KVALITET = {0: 86, 1: 84, 2: 82, 3: 78, 4: 72, 5: 70, 6: 68, 7: 64, 8: 62, 9: 62}

# ── hentning med lager på disk ──
GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/{lag}/default/{tid}500m/{z}/{y}/{x}.{e}'
S2 = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless/default/WGS84/{z}/{y}/{x}.jpg'
HØJDE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
FELTER = {5: (40, 20), 6: (80, 40)}
def hent(url, fil):
    if os.path.exists(fil) and os.path.getsize(fil): return fil
    os.makedirs(os.path.dirname(fil) or '.', exist_ok=True)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (verdensoverblik kortbygger)'}), timeout=60) as r: d = r.read()
            t = f'{fil}.{threading.get_ident()}'; open(t, 'wb').write(d); os.replace(t, fil); return fil
        except urllib.error.HTTPError as e:
            if e.code in (400, 404): return None
        except Exception: pass
        time.sleep(1.5 * (i + 1))
    return None
def mange(job, n=16):
    with cf.ThreadPoolExecutor(n) as ex: return list(ex.map(lambda j: hent(*j), job))
def mosaik(lag, z, e='jpeg', tid=''):
    """hele verden fra NASA GIBS som én fil på disken (BGR)"""
    fil = f'{lag}_{z}.npy'
    if not os.path.exists(fil):
        w, h = FELTER[z]; sti = lambda y, x: f'gibs/{lag}/{z}/{y}/{x}.{e}'
        mange([(GIBS.format(lag=lag, tid=tid, z=z, y=y, x=x, e=e), sti(y, x)) for y in range(h) for x in range(w)])
        a = np.lib.format.open_memmap(fil, 'w+', np.uint8, (h * 512, w * 512, 3))
        for y in range(h):
            for x in range(w):
                b = cv2.imread(sti(y, x))
                if b is not None: a[y*512:y*512+512, x*512:x*512+512] = b
        a.flush()
    return np.load(fil, mmap_mode='r')
def højder(z):
    fil = f'dem{z}.npy'
    if not os.path.exists(fil):
        n = 2 ** z; mange([(HØJDE.format(z=z, x=x, y=y), f'dem/{z}/{y}/{x}.png') for y in range(n) for x in range(n)], 40)
        a = np.zeros((n * 256, n * 256), np.float32)
        for y in range(n):
            for x in range(n):
                b = cv2.imread(f'dem/{z}/{y}/{x}.png')
                if b is not None: b = b[:, :, :3].astype(np.float32); a[y*256:y*256+256, x*256:x*256+256] = b[:, :, 2] * 256 + b[:, :, 1] + b[:, :, 0] / 256 - 32768
        np.save(fil, a)
    return np.load(fil, mmap_mode='r')
def sentinel(z, vest, syd, øst, nord):
    d = 360 / 512 / 2 ** z; B, H = 2 ** (z + 1), 2 ** z
    x0, x1, y0, y1 = int((vest + 180) / d), int(round((øst + 180) / d)), int((90 - nord) / d), int(round((90 - syd) / d))
    ud = Image.new('RGB', (x1 - x0, y1 - y0)); job, sted = [], []
    for y in range(y0 // 256, (y1 - 1) // 256 + 1):
        for x in range(x0 // 256, (x1 - 1) // 256 + 1):
            if 0 <= y < H: job.append((S2.format(z=z, y=y, x=x % B), f's2/{z}/{y}/{x % B}.jpg')); sted.append((x * 256 - x0, y * 256 - y0))
    for f, p in zip(mange(job), sted):
        if f: ud.paste(Image.open(f).convert('RGBA').convert('RGB'), p)
    return np.asarray(ud)

# ── farver og skygger ──
VÆGT = np.array([.30, .59, .11], np.float32); BRED = 32768
DYBDE = [0, 30, 120, 400, 1200, 2800, 4200, 5600, 8000]
HAV = np.array([(38, 104, 132), (31, 92, 122), (24, 76, 106), (17, 60, 90), (13, 48, 76), (10, 37, 62), (8, 29, 51), (6, 22, 41), (4, 15, 30)], np.float32) / 255
def blød(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grader(c, k, h):
    """c er NASA's rå farve, k samme med NASA's terrænskygge, h højden. Giver land, hav og hvor der er vand."""
    vand = 1 - blød(8, 17, np.maximum(c[:, :, 0], (c[:, :, 1] - 7) * .75)); vand = cv2.GaussianBlur(vand, (0, 0), .6)
    q = np.power(np.clip(((k * VÆGT).sum(2) + 5) / ((c * VÆGT).sum(2) + 5), .45, 1.5) / .985, 1.75)
    v = np.minimum(c / 255, .90); m = (v * VÆGT).sum(2, keepdims=True); v = np.clip(m + (v - m) * 1.13, 0, 1)
    v = np.power(np.clip(v * 1.18 + .012, 0, 1.2), .86) * np.array([1.02, 1, .965], np.float32); v = np.where(v > .58, .58 + (v - .58) * .64, v)
    land = top(v * q[:, :, None]); d = np.clip(-h, 0, 9000); hav = np.stack([np.interp(d, DYBDE, HAV[:, i]).astype(np.float32) for i in range(3)], 2)
    hav += np.clip(np.maximum(c - np.array([3, 9, 24], np.float32), 0) / 255 * vand[:, :, None] * 2.1, 0, .32)
    sø = blød(-4, 6, h)[:, :, None]; return land, hav * (1 - sø) + np.array([.040, .150, .215], np.float32) * sø, vand
def top(v): return np.where(v > .80, .80 + (1 - np.exp(-(v - .80) / .2)) * .2, v)
def højde(D, rækker, søjler, n):
    M = D.shape[0]; lat = np.clip(90 - (rækker + .5) * 180 / (n // 2), -89.99, 89.99); s = np.sin(np.radians(np.clip(lat, -85., 85.)))
    my = (.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * M - .5; a, b = int(max(0, np.floor(my.min()) - 2)), int(min(M, np.ceil(my.max()) + 3)); mx = ((søjler % n) + .5) / n * M - .5
    H = cv2.remap(np.asarray(D[a:b]), np.tile(mx.astype(np.float32)[None], (len(rækker), 1)), np.tile((my - a).astype(np.float32)[:, None], (1, len(søjler))), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    k = np.clip((lat - 82) / 2.8, 0, 1).astype(np.float32)[:, None]; return H * (1 - k) - 2800 * k            # jævn havbund ved Nordpolen
def relief(H, km, ex, cosl=1.):
    """lys fra nordvest. Bjergene overdrives mere, jo længere væk kortet ses fra."""
    g = lambda q, s: cv2.GaussianBlur(q, (0, 0), s)
    def hs(q, e):
        dx = cv2.Sobel(q, cv2.CV_32F, 1, 0, ksize=3, scale=1/8) * e / (km * 1000 * cosl); dy = cv2.Sobel(q, cv2.CV_32F, 0, 1, ksize=3, scale=1/8) * e / (km * 1000)
        return (dx * .50 + dy * .52 + .69) / np.sqrt(dx * dx + dy * dy + 1) / .69
    land, hav = np.maximum(H, 0), np.minimum(H, 0)
    s = np.clip(.62 * hs(g(land, .8), ex) + .38 * hs(g(land, 3.), ex * 1.8), .32, 1.7) * (1 + .15 * np.clip((land - g(land, 13)) / 1400, -1, 1))
    return np.power(s, .92), 1 + (np.clip(.6 * hs(g(hav, 1.), ex * .62) + .4 * hs(g(hav, 3.4), ex * 1.05), .55, 1.5) - 1) * .62
def lysning(D, n, rækker):
    b = 2048 * 2 ** n; P = 48; r = np.arange(rækker[0] - P, rækker[-1] + 1 + P); H = np.concatenate([højde(D, r, np.arange(i * b // 2, (i + 1) * b // 2), b) for i in range(2)], 1)
    H = np.concatenate([H[:, -P:], H, H[:, :P]], 1); lat = np.clip(90 - (r + .5) * 180 / (b // 2), -89.9, 89.9)
    s, h = relief(H, 40075.017 / b, {0: 30, 1: 18, 2: 10, 3: 4.6, 4: 2.}[n], np.maximum(np.cos(np.radians(lat)), .14).astype(np.float32)[:, None]); return s[P:-P, P:-P], h[P:-P, P:-P]
def læg(c, vand, land, hav): w = vand.astype(np.float32) / 255; return top(c.astype(np.float32) / 255 * (land * (1 - w) + hav * w)[:, :, None])
def tal(v): return np.clip(v * 255 + .5, 0, 255).astype(np.uint8)
def gem(fil, a, q): os.makedirs(os.path.dirname(fil), exist_ok=True); Image.fromarray(a).save(fil, quality=q, method=6); return os.path.getsize(fil)

# ── trin ──
def verden():
    A, B, D = mosaik('BlueMarble_NextGeneration', 6), mosaik('BlueMarble_ShadedRelief', 6), højder(6)
    if not os.path.exists('vand0.npy'):
        F = np.lib.format.open_memmap('farve4.npy', 'w+', np.uint8, (BRED // 2, BRED, 3)); V = np.lib.format.open_memmap('vand4.npy', 'w+', np.uint8, (BRED // 2, BRED))
        for s in range(16):
            a, b = np.asarray(A[s*1280:s*1280+1280]), np.asarray(B[s*1280:s*1280+1280])
            for i in range(4):
                X = slice(i * 8192, i * 8192 + 8192); f = lambda q: cv2.resize(q[:, i*10240:(i+1)*10240], (8192, 1024), interpolation=cv2.INTER_AREA)[:, :, ::-1].astype(np.float32)
                l, h, w = grader(f(a), f(b), højde(D, np.arange(s * 1024, s * 1024 + 1024), np.arange(i * 8192, i * 8192 + 8192), BRED))
                F[s*1024:s*1024+1024, X] = tal(l * (1 - w[:, :, None]) + h * w[:, :, None]); V[s*1024:s*1024+1024, X] = tal(w)
            print('verden, del', s + 1, 'af 16', flush=True)
        for n in (3, 2, 1, 0):
            b = 2048 * 2 ** n; f = np.lib.format.open_memmap(f'farve{n}.npy', 'w+', np.uint8, (b // 2, b, 3)); v = np.lib.format.open_memmap(f'vand{n}.npy', 'w+', np.uint8, (b // 2, b)); m = min(8192, b)
            for y in range(0, b // 2, 1024):
                for x in range(0, b, 8192):
                    for ind, ud in ((F, f), (V, v)): ud[y:y+1024, x:x+8192] = cv2.resize(np.asarray(ind[y*2:y*2+2048, x*2:x*2+16384]), (m, 1024), interpolation=cv2.INTER_AREA)
            F, V = f, v
    for n in range(5):
        F, V = np.load(f'farve{n}.npy', mmap_mode='r'), np.load(f'vand{n}.npy', mmap_mode='r'); sum_ = 0
        for ry in range(2 ** n):
            r = np.arange(ry * 1024, ry * 1024 + 1024); s, b = lysning(D, n, r)
            for rx in range(2 ** (n + 1)):
                X = slice(rx * 1024, rx * 1024 + 1024); w = np.asarray(V[r[0]:r[-1]+1, X])
                if n >= 3 and (w < 235).mean() < .0004: continue                      # åbent hav: det grovere trin er lige så skarpt
                sum_ += gem(f'{UD}/jord/{n}/{ry}-{rx}.webp', tal(læg(np.asarray(F[r[0]:r[-1]+1, X]), w, s[:, X], b[:, X])), KVALITET[n])
        print('trin', n, round(sum_ / 1e6, 1), 'MB', flush=True)

PAD = 32; RING = [(0, 0)] + [(2.6 * math.cos(i * math.pi / 4), 2.6 * math.sin(i * math.pi / 4)) for i in range(8)]
def toner(v): v = np.power(np.maximum(v - np.array([.022, .070, .118], np.float32), .0015), .76) * 1.27; return np.where(v > .56, .56 + (v - .56) * .46, v)
def bland(s, l, b, hav, f):
    """Sentinel-2 (s) med Blue Marbles farver (b). l er Sentinel-2 i samme grovhed som b. Samme regnestykke som MIX i klode.js: ret begge steder."""
    r, g, bl = s[:, :, 0], s[:, :, 1], s[:, :, 2]; vb = blød(.03, .10, b[:, :, 2] - b[:, :, 0])[:, :, None]
    vand = np.maximum((blød(.020, .050, bl - g) * (1 - blød(.17, .27, r)))[:, :, None], blød(.86, 1., f))
    vand = np.maximum(vand, (blød(.004, .022, bl - g) * (1 - blød(.075, .10, r)))[:, :, None] * blød(.02, .25, f))      # lavt vand og ålegræs ud for kysten
    land = toner(s) * np.power(np.clip((b + .02) / (toner(l) + .02), .5, 1.7), (1 - vb) * .86); m = (land * VÆGT).sum(2, keepdims=True); land = m + (land - m) * .95
    q = blød(0, .22, f); blå = np.array([.045, .155, .215], np.float32) * (1 - q) + hav * q + np.array([.20, 1., .82], np.float32) * np.clip((g - .74 * bl) * 1.5, 0, .26)[:, :, None]
    return np.clip(land * (1 - vand) + blå * vand, 0, 1)
def naer(kun=''):
    D = højder(6); F, V = np.load('farve4.npy', mmap_mode='r'), np.load('vand4.npy', mmap_mode='r'); lag = {}; job = set(); sum_ = 0
    def grund(x, y):
        if (x, y) not in lag:
            r = np.arange(y * 1024 - PAD, y * 1024 + 1024 + PAD); s, b = lysning(D, 4, r); X, Y = slice(x * 1024 - PAD, x * 1024 + 1024 + PAD), slice(r[0], r[-1] + 1); d = 11.25; p = PAD * d / 1024
            lag[x, y] = tal(læg(np.asarray(F[Y, X]), np.asarray(V[Y, X]), s[:, X], b[:, X])), sentinel(6, x * d - 180 - p, 90 - y * d - d - p, x * d - 180 + d + p, 90 - y * d + p)
        return lag[x, y]
    for n, v, s, ø, nord in OMRÅDER:
        d = 180 / 2 ** n; job |= {(n, x, y) for y in range(int((90 - nord) / d), int((90 - s) / d) + 1) for x in range(int((v + 180) / d), int((ø + 180) / d) + 1)}
    for n, x, y in sorted(job):
        if kun and f'{n}/{y}-{x}' not in kun.split(','): continue
        k = 2 ** (n - 4); B4, L4 = grund(x // k, y // k); d = 180 / 2 ** n; w = 1024 / k; u = (np.arange(1024) + .5) / 1024 * w - .5
        mx = np.tile((u + (x % k) * w + PAD)[None].astype(np.float32), (1024, 1)); my = np.tile((u + (y % k) * w + PAD)[:, None].astype(np.float32), (1, 1024))
        tag = lambda a, q=(0, 0): cv2.remap(a, mx + np.float32(q[0]), my + np.float32(q[1]), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) / 255
        hav = f = 0
        for q in RING: t = tag(B4, q); v = blød(.08, .16, t[:, :, 2] - t[:, :, 0])[:, :, None]; hav = hav + t * v; f = f + v
        hav = (hav + np.array([.122, .360, .475], np.float32) * .02) / (f + .02); grov = lambda a: cv2.GaussianBlur(a, (0, 0), 3.2)
        o = bland(sentinel(n + 2, x * d - 180, 90 - y * d - d, x * d - 180 + d, 90 - y * d).astype(np.float32) / 255, tag(grov(L4)), tag(grov(B4)), hav, f / 9)
        if (blød(.03, .09, o[:, :, 2] - o[:, :, 0]) > .95).mean() > .9985: continue          # kun hav
        sum_ += gem(f'{UD}/jord/{n}/{y}-{x}.webp', tal(o), KVALITET[n])
    print('nærbilleder', round(sum_ / 1e6, 1), 'MB')

def ne(l, p): f = p * p; g = f * f; return l * (.8707 - .131979 * f + g * (-.013791 + g * (.003971 * f - .001529 * g))), p * (1.007226 + f * (.015085 + g * (-.044475 + .028874 * f - .005916 * g)))
def forside(U=4, S=2):
    """Verdenskortet på Overblik i samme projektion som src/map.json. Udsnittet står også i .verden i live.css og i rim() i klode.js."""
    X0, X1, Y0, Y1, K, OX, OY = -100, 1050, 8, 478, 185.01300522314244, 500, 272.52070856552155; w, h = int((X1 - X0) * U * S), int((Y1 - Y0) * U * S)
    gx = (np.arange(w, dtype=np.float32) + .5) / (U * S) + X0; gy = (np.arange(h, dtype=np.float32) + .5) / (U * S) + Y0; p = (OY - gy.astype(np.float64)) / K; y0 = p.copy()
    for _ in range(12): f = p * p; g = f * f; p -= (ne(0, p)[1] - y0) / (1.007226 + f * (.045255 + g * (-.311325 + .259866 * f - .065076 * g)))
    m = ne(1, p)[0]; lat = np.degrees(p).astype(np.float32)[:, None] * np.ones((1, w), np.float32); ln = ((np.degrees(((gx - OX)[None] / K) / m[:, None]).astype(np.float32) + 180) % 360) - 180
    F, V = np.load('farve2.npy'), np.load('vand2.npy'); B = F.shape[1]; rund = lambda a: np.concatenate([a[:, -64:], a, a[:, :64]], 1); mx = ((ln + 180) / 360 * B + 63.5).astype(np.float32); my = ((90 - lat) / 180 * F.shape[0] - .5).astype(np.float32)
    c, va = cv2.remap(rund(F), mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), cv2.remap(rund(V), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    D = np.asarray(højder(5)); N = D.shape[0]; s = np.sin(np.radians(np.clip(lat, -85, 85))); H = cv2.remap(D, ((ln + 180) / 360 * N - .5).astype(np.float32), ((.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * N - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    k = np.clip((lat - 82.5) / 2.5, 0, 1); a, b = relief(H * (1 - k) - 2800 * k, 111.2 * .35531 / (U * S), 10); ud = læg(c, va, a, b).astype(np.float32)
    subprocess.run(['node', os.path.join(SIDE, 'src/kort/graenser.mjs'), 'graenser.json'], check=True); linjer = []
    for l in json.load(open('graenser.json')):
        q = np.radians(np.array(l))
        for skift in (0, -2 * np.pi):
            x, y = ne(q[:, 0] + skift, q[:, 1]); X, Y = (OX + x * K - X0) * U * S, (OY - y * K - Y0) * U * S
            for i in np.split(np.arange(len(X)), np.where(np.abs(np.diff(X)) > w * .3)[0] + 1):
                if len(i) > 1: linjer.append(np.round(np.stack([X[i], Y[i]], 1) * 16).astype(np.int32))
    def streg(t): a = np.zeros((h, w), np.uint8); cv2.polylines(a, linjer, False, 255, max(1, round(t * U * S)), cv2.LINE_AA, 4); return a.astype(np.float32)[:, :, None] / 255
    ud *= 1 - .22 * cv2.GaussianBlur(streg(.9), (0, 0), 1.6)[:, :, None]; t = streg(.36); ud = ud * (1 - .46 * t) + np.array([.95, .98, .94], np.float32) * .46 * t; x, y = gx[None], gy[:, None]
    al = blød(-40 + 62 * blød(230, 400, y), 66 + 22 * blød(230, 400, y), x) * (1 - blød(985, 1046, x)) * blød(12, 64, y) * (1 - blød(436, 476, y)); mål = (w // S, h // S)
    ud, al = cv2.resize(ud.astype(np.float32), mål, interpolation=cv2.INTER_AREA), cv2.resize(al.astype(np.float32), mål, interpolation=cv2.INTER_AREA); ud = np.clip(ud + (ud - cv2.GaussianBlur(ud, (0, 0), 1.)) * .35, 0, 1)
    im = Image.fromarray(np.dstack([np.where(al[:, :, None] < .002, np.array([9, 20, 32], np.uint8), tal(ud)), tal(al)]), 'RGBA')
    im.save(f'{UD}/verden.webp', quality=86, method=6, alpha_quality=80); im.resize((2300, 940), Image.LANCZOS).save(f'{UD}/verden-lille.webp', quality=80, method=6, alpha_quality=80)

def tilbehør():
    """bjergenes højder, skyer, bylys og reservekortet til computere uden WebGL2"""
    n = 4096; H = np.maximum(np.concatenate([højde(højder(6), np.arange(n // 2), np.arange(i * n // 2, (i + 1) * n // 2), n) for i in range(2)], 1), 0)
    Image.fromarray(tal(np.sqrt(cv2.GaussianBlur(H, (0, 0), .7) / 8848))).save(f'{UD}/hojder.webp', lossless=True, method=6)
    hent('https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg', 'skyer8k.jpg')
    Image.fromarray(cv2.resize(cv2.imread('skyer8k.jpg', 0), (6144, 3072), interpolation=cv2.INTER_AREA)).save(f'{UD}/skyer.webp', quality=66, method=6)
    a = mosaik('VIIRS_Black_Marble', 5, 'png', '2016-01-01/'); L = np.zeros(a.shape[:2], np.uint8)
    for y in range(0, len(L), 1024): b, g, r = [np.asarray(a[y:y+1024, :, i]).astype(np.float32) for i in range(3)]; L[y:y+1024] = np.clip(np.clip(r * .62 + g * .38 - b * .55 - 7, 0, 255) * 1.45, 0, 255)
    k = tal(np.power(cv2.resize(L, (8192, 4096), interpolation=cv2.INTER_AREA) / 255., .72)); k[k < 6] = 0; Image.fromarray(k).save(f'{UD}/bylys.webp', quality=62, method=6)
    o = Image.new('RGB', (4096, 2048))
    for y in range(2):
        for x in range(4): o.paste(Image.open(f'{UD}/jord/1/{y}-{x}.webp'), (x * 1024, y * 1024))
    o.save(f'{UD}/earth.jpg', quality=84, optimize=True, progressive=True); o.resize((2048, 1024), Image.LANCZOS).save(f'{UD}/earth-sm.jpg', quality=84, optimize=True, progressive=True)

def liste():
    """assets/jord.js: hvilke fliser der findes"""
    sti = f'{UD}/jord'; ud = [' '.join(sorted((f[:-5] for f in os.listdir(f'{sti}/{n}')), key=lambda s: tuple(map(int, s.split('-'))))) for n in sorted(int(d) for d in os.listdir(sti))]
    open(sti + '.js', 'w').write('/* Hvilke fliser der ligger i assets/jord/<trin>/<række>-<kolonne>.webp, og hvor finere billeder hentes, når der er internet.\n   Listen skrives af src/kort/byg.py. */\n'
        'window.voJord={\n  net:{url:"' + S2 + '",til:9},\n  fliser:[\n' + ',\n'.join(f'    "{o}"' for o in ud) + '\n  ]\n};\n')
    print('fliser pr. trin', [len(o.split()) for o in ud])

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('hvad', choices=['alt', 'verden', 'naer', 'forside', 'tilbehør', 'liste']); p.add_argument('--lager', default=os.path.expanduser('~/.verdensoverblik-kort'))
    p.add_argument('--kun', default='', help='fx 8/48-273,8/48-274'); p.add_argument('--ud', default=UD); a = p.parse_args()
    UD = os.path.abspath(a.ud); os.makedirs(a.lager, exist_ok=True); os.chdir(a.lager)
    if a.hvad in ('alt', 'verden') or a.hvad in ('naer', 'forside') and not os.path.exists('vand0.npy'): verden()
    if a.hvad in ('alt', 'naer'): naer(a.kun)
    if a.hvad in ('alt', 'forside'): forside()
    if a.hvad in ('alt', 'tilbehør'): tilbehør()
    if a.hvad != 'forside' and a.hvad != 'tilbehør': liste()
