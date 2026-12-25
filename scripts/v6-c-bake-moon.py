"""Bake NASA's LROC colour and LOLA elevation maps into one equirectangular texture.

R holds reflectance. G and B hold the east and north surface slopes, exaggerated for
raking light. Sources: https://svs.gsfc.nasa.gov/4720/ (CGI Moon Kit, public domain).
Usage: python scripts/v6-c-bake-moon.py LROC.jpg LDEM.tif OUTPUT.webp
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

W, H, RADIUS_KM, RELIEF, RANGE = 2048, 1024, 1737.4, 3.2, 1.25
colour = np.asarray(Image.open(sys.argv[1]).convert('L').resize((W, H), Image.LANCZOS), np.float32) / 255
height = np.asarray(Image.open(sys.argv[2]), np.float32)
height = np.asarray(Image.fromarray(height).resize((W, H), Image.BICUBIC), np.float32)
lat = (0.5 - (np.arange(H) + .5) / H) * np.pi
step = np.pi / H
padded = np.concatenate([height[:, -2:], height, height[:, :2]], 1)
east = (padded[:, 3:-1] - padded[:, 1:-3]) / (2 * step * RADIUS_KM * np.maximum(np.cos(lat), .12)[:, None])
north = -np.gradient(height, axis=0) / (step * RADIUS_KM)
# The elevation grid is coarser than the photograph. Fine craters come from the reflectance detail.
detail = colour - gaussian_filter(colour, 5, mode=('nearest', 'wrap'))
low, high = np.percentile(colour, (.5, 99.7))
albedo = np.clip((colour - low) / (high - low), 0, 1) * .88 + .12
pack = lambda s: np.clip(s * RELIEF / RANGE, -1, 1) * .5 + .5
out = np.stack([albedo ** 1.15, pack(east), pack(north)], -1)
image = Image.fromarray(np.uint8(out * 255 + .5))
image.save(sys.argv[3], quality=86, method=6)
print(image.size, colour.min(), colour.max(), float(np.abs(east).max()), float(albedo.mean()))
