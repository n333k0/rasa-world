# Reduce the Everything page's screenshots to 960x600 (run from thrill-city/ after the batch).
import glob
from PIL import Image
for f in glob.glob('home/shots/*.jpg'):
    im = Image.open(f)
    if im.width > 960: im.convert('RGB').resize((960, 600), Image.LANCZOS).save(f, quality=84)
