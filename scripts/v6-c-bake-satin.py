"""Grade the studio's draped satin to black for v6-c, at a size that stays crisp on large screens.

python scripts/v6-c-bake-satin.py v6-c/assets/satin.webp
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, uniform_filter

shadow, light, contrast = (.95, .98, 1.04), (1.00, .987, .97), 1.08  # cool black in the folds, near-white where the light lands
source = Image.open(Path(__file__).resolve().parents[1] / 'v5/assets/collection-satin.webp').convert('RGB')
y = (np.asarray(source) / 255.) ** 2.2 @ np.array([.42, .42, .16])  # weigh red less than the eye does, so the bronze corner does not outshine the rest

def smooth(x, radius, edge):  # a guided filter: takes out the pebbled grain that reads as leather, and keeps the edges of the folds
    size = 2 * radius + 1; mean = lambda v: uniform_filter(v, size, mode='nearest')
    m = mean(x); spread = mean(x * x) - m * m; a = spread / (spread + edge)
    return mean(a) * x + mean(m - a * m)

y = np.log(y + .004); fine = smooth(smooth(y, 5, .05), 9, .03); y = np.exp(fine + .10 * (y - fine)) - .004
y = np.asarray(Image.fromarray(y.astype(np.float32)).resize((2560, 1440), Image.BICUBIC)).clip(0).astype(float)
y = .62 * gaussian_filter(y, 3.5) + .38 * gaussian_filter(y, 20)  # a touch out of focus, so the folds sit behind the icons instead of competing with them
y = y / (1 + 3.2 * y) * 1.55  # satin glows where it turns to the light; only wet things glare
y = .16 * (y / .16) ** contrast + .0016
t = np.clip(y / .30, 0, 1)[..., None] ** .6
out = y[..., None] * (np.array(shadow) * (1 - t) + np.array(light) * t)
# The page relights the folds from its own lamp, so it also needs their shape: a fold that catches light stands proud, a dark one lies deep.
relief = np.log(y + .012); relief = gaussian_filter(relief, 26) - .55 * gaussian_filter(relief, 210); low, high = np.percentile(relief, (.2, 99.8))
out = np.clip(out, 0, 1) ** (1 / 2.2) * 255 + np.random.default_rng(6).normal(0, .8, y.shape)[..., None]  # a little grain, so the dark slopes never band
out[..., 1] = (relief - low) / (high - low) * 235 + 10  # red keeps the tone, green the height
out[..., 2] = out[..., 0]
Image.fromarray(np.clip(out + .5, 0, 255).astype(np.uint8)).save(sys.argv[1], quality=90, method=6)
print(sys.argv[1], Path(sys.argv[1]).stat().st_size // 1024, 'KB')
