"""Erzeugt data/*.png und data/atlas.json.
Aufruf: python3 build-data.py <kacheln/> <blue-marble.jpg> <countries-50m.json> <zielordner>
Kacheln: AWS Open Data "Terrain Tiles" (terrarium), Dateiname z_x_y.png, z4 weltweit und z8 fuer die Alpen."""
import sys, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
T, BM, CO, OUT = sys.argv[1:5]

def load(z, x0, x1, y0, y1):
    a = np.zeros(((y1-y0+1)*256, (x1-x0+1)*256), np.float32)
    for x in range(x0, x1+1):
        for y in range(y0, y1+1):
            t = np.asarray(Image.open(f'{T}/{z}_{x}_{y}.png').convert('RGB')).astype(np.float32)
            a[(y-y0)*256:(y-y0+1)*256, (x-x0)*256:(x-x0+1)*256] = t[..., 0]*256+t[..., 1]+t[..., 2]/256-32768
    return a

def sample(a, z, x0, y0, lon, lat):
    n = 256*2**z
    px = (lon+180)/360*n - x0*256 - .5
    py = (1-np.arcsinh(np.tan(np.radians(np.clip(lat, -85, 85))))/np.pi)/2*n - y0*256 - .5
    if a.shape[1] == n: px = px % n
    ix = np.floor(px).astype(int); iy = np.clip(np.floor(py).astype(int), 0, a.shape[0]-2)
    fx = px-ix; fy = np.clip(py-iy, 0, 1)
    ix1 = (ix+1) % a.shape[1]; ix = ix % a.shape[1]
    return (a[iy, ix]*(1-fx)+a[iy, ix1]*fx)*(1-fy)+(a[iy+1, ix]*(1-fx)+a[iy+1, ix1]*fx)*fy

def enc(h, f):                                   # 10-m-Stufen, 16 bit in R und G
    v = np.clip(np.round(h/10)+2000, 0, 65535).astype(np.uint16)
    Image.fromarray(np.dstack([v >> 8, v & 255, np.zeros_like(v)]).astype(np.uint8)).save(f, optimize=True)

W, H = 4096, 2048
g = load(4, 0, 15, 0, 15)
lon, lat = np.meshgrid((np.arange(W)+.5)/W*360-180, 90-(np.arange(H)+.5)/H*180)
h = sample(g, 4, 0, 0, lon, lat)
h[(lat < -85)] = np.maximum(h[lat < -85], 2700)
enc(h, f'{OUT}/height.png')

def tile(lo, la, z): n = 2**z; return int((lo+180)/360*n), int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
x0, y0 = tile(4.9, 49.1, 8); x1, y1 = tile(17.1, 43.4, 8)
a = load(8, x0, x1, y0, y1)
aw, ah = 12*96, int(5.5*96)
lo2, la2 = np.meshgrid(5+(np.arange(aw)+.5)/96, 49-(np.arange(ah)+.5)/96)
enc(sample(a, 8, x0, y0, lo2, la2), f'{OUT}/alps.png')

# Klima: R trocken, G tropisch, B Eis
bw, bh = 1024, 512
c = np.asarray(Image.open(BM).convert('RGB').resize((bw, bh), Image.BOX)).astype(np.float32)
hs = np.asarray(Image.fromarray(h).resize((bw, bh), Image.BOX))
la = 90-(np.arange(bh)+.5)/bh*180; la = np.repeat(la[:, None], bw, 1)
r, gg, b = c[..., 0], c[..., 1], c[..., 2]
land = hs > 0
ss = lambda x, a, b: np.clip((x-a)/(b-a), 0, 1)
ice = ss(np.minimum(np.minimum(r, gg), b), 120, 190)*land*((abs(la) > 50) | (hs > 2600))
ice = np.maximum(ice, ss(abs(la), 76, 82)*land); ice = np.maximum(ice, (la < -62)*land*1.)
dry = ss(r-b, 38, 75)*ss(r, 95, 150)*land*(1-ice)
lom = np.radians((np.arange(bw)+.5)/bw*360)[None, :]; wob = 3*np.sin(lom*7+la*.2)+2*np.sin(lom*17-la*.35)
jun = ss(20-abs(la)+wob, 0, 11)*ss(105-r, 0, 45)*land*(1-dry)
im = Image.fromarray((np.dstack([dry, jun, ice])*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
im.save(f'{OUT}/climate.png', optimize=True)

# Atlasseiten: Sechseck-Raster aus Laendergrenzen
topo = json.load(open(CO)); sc, tr = topo['transform']['scale'], topo['transform']['translate']
arcs = []
for arc in topo['arcs']:
    x = y = 0; o = []
    for p in arc: x += p[0]; y += p[1]; o.append((x*sc[0]+tr[0], y*sc[1]+tr[1]))
    arcs.append(o)
def ring(r):
    o = []
    for i in r: s = arcs[i] if i >= 0 else arcs[~i][::-1]; o += s[1:] if o else s
    return o
def polys(names):
    for gm in topo['objects']['countries']['geometries']:
        if names is None or gm['properties']['name'] in names:
            for p in ([gm['arcs']] if gm['type'] == 'Polygon' else gm['arcs']): yield [ring(q) for q in p]
def page(names, box, cols, frac=.42):
    l0, b0, l1, t1 = box; k = math.cos(math.radians((b0+t1)/2)); S = 40; dx = (l1-l0)/cols
    m = Image.new('L', (cols*S, int((t1-b0)/k*0+(t1-b0)/dx*S/k)), 0); d = ImageDraw.Draw(m)
    f = lambda p: ((p[0]-l0)/dx*S, (t1-p[1])/dx*S/k)
    for P in polys(names):
        if len(P[0]) > 2: d.polygon([f(p) for p in P[0]], fill=1)
    A = np.asarray(m); out = []; rh = S*math.sqrt(3)/2
    for j in range(int(A.shape[0]/rh)+1):
        for i in range(cols):
            cx = (i+.5+(j % 2)*.5)*S; cy = (j+.5)*rh
            w = A[int(max(0, cy-S/2)):int(cy+S/2), int(max(0, cx-S/2)):int(cx+S/2)]
            if w.size and w.mean() > frac: out.append([i, j])
    return out
EU = ['Portugal','Spain','France','Belgium','Netherlands','Luxembourg','Germany','Denmark','Switzerland','Liechtenstein','Austria','Italy','San Marino','Slovenia','Croatia','Bosnia and Herz.','Serbia','Montenegro','Kosovo','Albania','Macedonia','North Macedonia','Greece','Bulgaria','Romania','Moldova','Hungary','Slovakia','Czechia','Poland','Lithuania','Latvia','Estonia','Belarus','Ukraine','Finland','Sweden','Norway','United Kingdom','Ireland','Iceland','Andorra','Monaco']
A = {'schweiz': page(['Switzerland'], (5.9, 45.75, 10.6, 47.85), 17),
     'alpen': page(['Switzerland','Austria','Liechtenstein','Slovenia','Italy','Germany'], (6, 44, 16.6, 49), 20),
     'europa': page(EU, (-25, 34.5, 41, 71.5), 27, .4),
     'welt': page(None, (-180, -60, 180, 84), 44, .4)}
json.dump(A, open(f'{OUT}/atlas.json', 'w'), separators=(',', ':'))
print({k: len(v) for k, v in A.items()})
