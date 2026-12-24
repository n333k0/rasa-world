# Splits brand/logo/thrill-city.png into parts so films can light it tube by tube and always end on the exact image.
#   parts.png  R = gold track (the hat)   G = rose script ("Thrill")   B = "CITY"   (soft masks)
#   flow.png   R = draw-on order along the track 0..1   G = writing order of the script 0..1   B = CITY letter order
#   glow.png   the logo's own light, blurred wide, for spill onto a scene (premultiplied RGB on black)
# Run from thrill-city/:  python3 motion/shared/logo/build-maps.py
from PIL import Image, ImageFilter
import numpy as np, sys
from skimage.graph import MCP_Geometric
from scipy import ndimage as ndi

SRC = 'brand/logo/thrill-city.png'; OUT = 'motion/shared/logo/'
im = Image.open(SRC).convert('RGBA'); n = np.asarray(im).astype(np.float32) / 255
H, W = n.shape[:2]; r, g, b, a = [n[..., i] for i in range(4)]
mx = n[..., :3].max(2); mn = n[..., :3].min(2); d = np.maximum(mx - mn, 1e-6)
s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
op = a > 0.2
yy, xx = np.mgrid[0:H, 0:W]
city = op & (yy >= 950) & (xx >= 455) & (xx <= 835)
gold0 = op & ~city & (h > 0.035) & (h < 0.17) & (s > 0.3)
# tidy: gold is a thin track; remove gold specks that sit inside the script, and script specks inside the track
gold = ndi.binary_opening(gold0, iterations=1)
lab, nl = ndi.label(gold); sz = ndi.sum(np.ones_like(lab), lab, range(1, nl + 1))
gold = np.isin(lab, [i + 1 for i in range(nl) if sz[i] > 400])
gold = ndi.binary_dilation(gold, iterations=2) & gold0 | gold
script = op & ~city & ~gold
core = ndi.binary_opening(script, iterations=6)                      # the script is thick; highlights on the track are thin
body = ndi.binary_dilation(core, iterations=9) & script
gold |= script & ~body; script = body
hook = script & (yy < 440) & (xx > 900)                              # the rose strand that ends in the hook is part of the ride
gold |= hook; script &= ~hook
print('pixels  gold %d  script %d  city %d' % (gold.sum(), script.sum(), city.sum()))

def geodesic(mask, seeds):
    """Travel distance inside the mask from the seed pixels (skimage minimum cost path, 8 neighbours)."""
    cost = np.where(mask, 1.0, -1.0)                     # negative cost = wall
    m = MCP_Geometric(cost, fully_connected=True)
    dist, _ = m.find_costs([(int(y), int(x)) for y, x in seeds if mask[y, x]])
    return np.where(mask, dist, np.inf).astype(np.float32)

def norm(dist, mask):
    out = np.zeros(mask.shape, np.float32); ok = mask & np.isfinite(dist)
    if ok.any(): out[ok] = dist[ok] / dist[ok].max()
    # pixels the walk never reached (islands): take the value of the nearest reached pixel
    miss = mask & ~ok
    if miss.any():
        idx = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True); out[miss] = out[idx[0][miss], idx[1][miss]]
    return out

# track: the route a train would take, traced by hand on the logo (image px). Every strand once, hidden parts included.
ROUTE = [(62,745),(110,742),(170,730),(240,712),(305,690),(450,730),(600,770),(750,800),(900,815),(1000,812),(1100,795),
         (1150,785),(1200,755),(1250,705),(1285,650),(1297,600),(1285,555),(1245,512),(1190,485),(1120,465),(1040,452),(950,443),
         (850,437),(760,428),(680,412),(600,392),(530,360),(475,318),(440,270),(425,215),(432,160),(460,110),(505,70),(560,45),
         (620,33),(680,33),(740,45),(800,75),(850,115),(895,165),(925,215),(945,265),(957,310),(962,330),
         (1000,300),(1050,262),(1100,232),(1150,212),(1180,215),(1197,245),(1190,280),(1165,310),(1120,340),(1060,365),(1000,385),
         (940,392),(900,398),(850,415),(800,432),(700,467),(600,502),(500,522),(400,538),(320,542),(250,545),(200,525),(150,502),
         (105,472),(72,445),(65,425),(85,408),(130,400),(190,388),(235,360),(265,318),(290,265),(315,210),(345,155),(385,108),
         (430,72),(480,48),(540,36),(600,30)]
from scipy.interpolate import splprep, splev
from scipy.spatial import cKDTree
rt = np.array(ROUTE, float); seg = np.r_[0, np.cumsum(np.hypot(*np.diff(rt, axis=0).T))]
tck, _ = splprep([rt[:, 0], rt[:, 1]], u=seg / seg[-1], s=len(rt) * 6.0, k=3)
uu = np.linspace(0, 1, 6000); px, py = splev(uu, tck); arc = np.r_[0, np.cumsum(np.hypot(np.diff(px), np.diff(py)))]; arc /= arc[-1]
gm = ndi.binary_dilation(gold, iterations=3)
gy, gx = np.where(gm); dd, ii = cKDTree(np.c_[px, py]).query(np.c_[gx, gy])
ft = np.zeros((H, W), np.float32); ft[gy, gx] = arc[ii]
print('track: route %.0f px long, gold pixels within %.1f px of it on average, %.1f%% further than 25 px' % (seg[-1], dd.mean(), 100 * (dd > 25).mean()))
import json
k = np.linspace(0, 5999, 400).astype(int)
json.dump({'size': [W, H], 'note': 'route of the coaster track through the logo, image px, in ride order; u = arc length 0..1',
           'path': [[round(float(px[i]), 1), round(float(py[i]), 1), round(float(arc[i]), 4)] for i in k]}, open(OUT + 'track.json', 'w'))
# script: written left to right; seed at the leftmost point of the T's crossbar, letters after it follow in x order
sm = ndi.binary_dilation(script, iterations=2)
ys, xs = np.where(script); k = np.argmin(xs); dist = geodesic(sm, [(ys[k], xs[k])])
# islands (the dot of the i, separate letters) start when the pen would reach their x position
lab, nl = ndi.label(sm); reach = np.isfinite(dist)
mainmax = dist[reach].max(); xr = xs.max() - xs.min()
for i in range(1, nl + 1):
    c = lab == i
    if reach[c].any(): continue
    cy, cx = np.where(c); k = np.argmin(cx)
    start = (cx.min() - xs.min()) / xr * mainmax
    dist[c] = geodesic(c, [(cy[k], cx[k])])[c] + start
fs = norm(dist, sm)
# CITY: letter by letter, each letter one value
lab, nl = ndi.label(ndi.binary_dilation(city, iterations=2)); fc = np.zeros((H, W), np.float32)
order = sorted(range(1, nl + 1), key=lambda i: np.where(lab == i)[1].min())
for j, i in enumerate(order): fc[lab == i] = (j + 0.5) / len(order)
print('script islands', nl, ' city letters', len(order))

def soft(m, rad=1.2): return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad))).astype(np.float32) / 255
parts = np.dstack([soft(ndi.binary_dilation(gold, iterations=1)), soft(ndi.binary_dilation(script, iterations=1)), soft(ndi.binary_dilation(city, iterations=1))])
Image.fromarray((np.clip(parts, 0, 1) * 255).astype(np.uint8)).save(OUT + 'parts.png', optimize=True)
def spread(f, m):   # extend flow values a few pixels past the mask so soft edges read a valid time
    idx = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True); return f[idx[0], idx[1]]
flow = np.dstack([spread(ft, gm), spread(fs, sm), spread(fc, fc > 0)])
Image.fromarray((np.clip(flow, 0, 1) * 255).astype(np.uint8)).save(OUT + 'flow.png', optimize=True)
# glow: light sources only (cream cores and bright rose), wide blur, half size
lum = np.clip((mx - 0.55) / 0.45, 0, 1) * a
src = (n[..., :3] * lum[..., None] * 255).astype(np.uint8)
gl = Image.fromarray(src).resize((W // 2, H // 2), Image.LANCZOS)
gl = Image.blend(gl.filter(ImageFilter.GaussianBlur(9)), gl.filter(ImageFilter.GaussianBlur(34)), 0.6)
gl.save(OUT + 'glow.jpg', quality=88)
# check sheet
def vis(f, m): 
    o = np.zeros((H, W, 3), np.uint8); o[..., 0] = (f * 255).astype(np.uint8); o[..., 1] = ((1 - f) * 200).astype(np.uint8); o[..., 2] = 90; o[~m] = 12; return Image.fromarray(o)
sheet = Image.new('RGB', (W * 3 // 2, H), (12, 12, 12))
for i, (f, m) in enumerate(((ft, gm), (fs, sm), (fc, fc > 0))): sheet.paste(vis(f, m).resize((W // 2, H // 2)), (i * W // 2, 0))
sheet.paste(Image.fromarray((np.clip(parts, 0, 1) * 255).astype(np.uint8)).resize((W // 2, H // 2)), (0, H // 2)); sheet.paste(gl, (W // 2, H // 2))
from PIL import ImageDraw
d = ImageDraw.Draw(sheet); d.line([(W + x / 2, H / 2 + y / 2) for x, y in zip(px[::20], py[::20])], fill=(0, 255, 255), width=2)
sheet.save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/logo-maps-check.jpg', quality=85)
