# Splits brand/logo/logo-neon.png into its tubes for the "Neon on" loop: hat crown, hat brim, the pink hook strand,
# "Thrill" and "CITY". It only writes masks (white = this tube); the loop always paints the brand file through them.
# python3 loops/tools/neon-masks.py   (run from thrill-city/, needs Pillow, numpy, scipy)
import os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as ndi
im = Image.open('brand/logo/logo-neon.png').convert('RGBA'); W, H = im.size
a = np.asarray(im).astype(np.float32) / 255; R, G, B, A = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
on = A > 0.04
K = W / 720.0                                   # js/logo.js traces the hat in "crop px" (720 wide)
HAT = {
 'hook': [[332,263],[400,243],[470,218],[530,190],[575,160],[605,126],[625,110],[640,121],[644,144],[636,166]],
 'crown': [[45,389],[100,384],[160,368],[203,340],[214,306],[196,284],[160,272],[110,256],[76,238],[62,220],[80,206],[118,197],[152,178],[170,145],[183,100],[203,57],[240,28],[295,14],[355,13],[405,23],[445,47],[475,80],[498,117],[513,152],[522,178]],
 'brim': [[300,17],[268,33],[250,62],[243,100],[250,140],[268,172],[300,198],[345,214],[400,224],[470,229],[545,238],[615,253],[665,274],[690,302],[697,332],[686,362],[656,391],[624,406]],
}
def dist_to(pts):
    m = Image.new('L', (W, H), 255); d = ImageDraw.Draw(m)
    d.line([(x * K, y * K) for x, y in pts], fill=0, width=3)
    return ndi.distance_transform_edt(np.asarray(m) > 0)
D = {k: dist_to(v) for k, v in HAT.items()}
# colour: gold tubes are warm (red well above blue), pink tubes and letters are not
warm = (R - B) / (np.maximum(R, B) + 1e-3)
gold = on & (warm > 0.28) & (G > B)
blur = lambda m, r: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
gold_s = blur(gold, 5); pink_s = blur(on & ~gold, 5)
xs = np.indices((H, W))[1]
city = on & (np.indices((H, W))[0] > H * 0.895) & (xs > W * 0.34)
hat_gold = on & ~city & (gold_s > pink_s * 0.9) & (np.minimum(D['crown'], D['brim']) < 30 * K / 2.3125 * 2.3125)
# the hook strand is pink like the letters: take what lies along its traced line, past the T crossbar tip
hook = on & ~city & ~hat_gold & (D['hook'] < 24 * K) & (xs > 316 * K)
cand = on & ~city & ~hat_gold & ~hook
# letters are thick strokes: thin pink slivers (highlights on the gold, the little cart) go back to the hat
core = ndi.binary_opening(cand, structure=ndi.generate_binary_structure(2, 1), iterations=11)
thrill = ndi.binary_propagation(core, mask=cand)
big, n = ndi.label(thrill); sizes = ndi.sum(thrill, big, range(1, n + 1)); thrill = np.isin(big, [i + 1 for i, v in enumerate(sizes) if v > 4000])
hat_gold = hat_gold | (cand & ~thrill)
# anything left unassigned near the gold tubes belongs to them
crown = hat_gold & (D['crown'] <= D['brim']); brim = hat_gold & ~crown
out = {'crown': crown, 'brim': brim, 'hook': hook, 'thrill': thrill, 'city': city}
for k, m in out.items():
    Image.fromarray((blur(m, 0.8) * 255).astype(np.uint8)).save(f'loops/assets/neon-{k}.png', optimize=True)
    print(k, int(m.sum()))
# check sheet
chk = np.zeros((H, W, 3), np.uint8); cols = {'crown': (255, 190, 60), 'brim': (255, 90, 30), 'hook': (60, 220, 255), 'thrill': (255, 60, 150), 'city': (240, 240, 240)}
for k, m in out.items(): chk[m] = cols[k]
Image.fromarray(chk).resize((W // 2, H // 2)).save(os.path.join(os.environ.get('TMPDIR', '/tmp'), 'thrill-neon-masks-check.png'))
