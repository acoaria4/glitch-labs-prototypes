"""Grade the black satin photographs for v6-c: one lies across a desktop, one hangs down a phone.

python scripts/v6-c-bake-satin.py wide.png v6-c/assets/satin.webp 2560
python scripts/v6-c-bake-satin.py tall.png v6-c/assets/satin-tall.webp 1296
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

source, target, width = Image.open(sys.argv[1]).convert('RGB'), Path(sys.argv[2]), int(sys.argv[3])
size = width, round(width * source.height / source.width); unit = max(size) / 2560
y = (np.asarray(source.resize(size, Image.LANCZOS)) / 255.) ** 2.2 @ np.array([.3, .59, .11])  # neutral: the cloth has no colour of its own
y = .80 * gaussian_filter(y, .8 * unit) + .20 * gaussian_filter(y, 14 * unit)  # crisp folds, with a breath of softness in the sheen
low, mid, high = np.percentile(y, (1, 50, 99.6))
y = np.clip((y - low) / (high - low), 0, None); gamma = np.log(.024) / np.log((mid - low) / (high - low))  # deep black for half the cloth, silver where a fold turns to the light
y = y ** gamma * .46; y = y / (1 + .55 * y) + .0016
# The page relights the folds from its own lamp, so it also needs their shape: a fold that catches light stands proud, a dark one lies deep.
relief = np.log(y + .012); relief = gaussian_filter(relief, 22 * unit) - .55 * gaussian_filter(relief, 210 * unit); a, b = np.percentile(relief, (.2, 99.8))
tone = np.clip(y, 0, 1) ** (1 / 2.2) * 255 + np.random.default_rng(6).normal(0, .7, y.shape)  # a little grain, so the dark slopes never band
out = np.stack([tone, (relief - a) / (b - a) * 235 + 10, tone], -1)  # red keeps the tone, green the height
Image.fromarray(np.clip(out + .5, 0, 255).astype(np.uint8)).save(target, quality=88, method=6)
print(target, size, target.stat().st_size // 1024, 'KB', 'tone percentiles', np.percentile(tone, (5, 25, 50, 75, 95, 99)).round())
