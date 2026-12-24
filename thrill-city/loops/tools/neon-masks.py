# Splits the one logo (brand/logo/thrill-city.png) into its tubes for the "Neon on" loop: hat crown, hat brim, the hook
# loop, "Thrill" and "CITY". It only writes masks (white = this tube); the loop always paints the brand file through them.
# The split comes from the maps the motion studio already keeps for the logo (motion/shared/logo/parts.png and flow.png,
# made by motion/shared/logo/build-maps.py), so both stay in step.
# python3 loops/tools/neon-masks.py   (run from thrill-city/, needs Pillow, numpy)
import os
import numpy as np
from PIL import Image, ImageFilter
P = np.asarray(Image.open('motion/shared/logo/parts.png').convert('RGB')).astype(np.float32) / 255
F = np.asarray(Image.open('motion/shared/logo/flow.png').convert('RGB')).astype(np.float32) / 255
gold, script, city = P[..., 0] > 0.5, P[..., 1] > 0.5, P[..., 2] > 0.5
u = F[..., 0]                                    # ride order along the track, 0..1
rng = lambda a, b: gold & (u >= a) & (u < b)
out = {
    'crown': rng(3 / 8, 5 / 8) | rng(7 / 8, 1.01),   # the dome and the left slope
    'brim': rng(0, 3 / 8) | rng(6 / 8, 7 / 8),       # the long lower sweep
    'hook': rng(5 / 8, 6 / 8),                       # the small loop on the right
    'thrill': script, 'city': city,
}
blur = lambda m, r: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
H, W = gold.shape
for k, m in out.items():
    Image.fromarray((blur(m, 1.2) * 255).astype(np.uint8)).save(f'loops/assets/neon-{k}.png', optimize=True)
    print(k, int(m.sum()))
chk = np.zeros((H, W, 3), np.uint8); cols = {'crown': (255, 190, 60), 'brim': (255, 90, 30), 'hook': (60, 220, 255), 'thrill': (255, 60, 150), 'city': (240, 240, 240)}
for k, m in out.items(): chk[m] = cols[k]
Image.fromarray(chk).resize((W // 2, H // 2)).save(os.path.join(os.environ.get('TMPDIR', '/tmp'), 'thrill-neon-masks-check.png'))
