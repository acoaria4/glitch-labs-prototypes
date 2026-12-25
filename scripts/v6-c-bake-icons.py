"""Bake the four app icons into one sheet for v6-c: colour above, material below.

python scripts/v6-c-bake-icons.py STUDIO_ICON.png v6-c/assets/icons.webp

Each icon is cropped to its tile. The lower half holds what the renderer needs to
light it: red is how far the artwork stands proud of the tile, green is how metallic it is.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

ROOT, S = Path(__file__).resolve().parents[1], 512
studio, output = Path(sys.argv[1]), Path(sys.argv[2])
sources = [ROOT / 'v5/assets' / f'{name}.webp' for name in ('expenses', 'aura', 'lumen')] + [studio]
sheet = np.zeros((S * 4, S * 2, 3), np.uint8)
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

for k, source in enumerate(sources):
    icon = Image.open(source).convert('RGBA')
    ys, xs = np.where(np.asarray(icon.getchannel('A')) > 200)
    if source.stem == 'lumen': ys = ys[ys < ys.min() + (xs.max() - xs.min()) * .985]  # leave out the painted thickness under the tile
    icon = icon.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)).resize((S, S), Image.LANCZOS)
    rgba = np.asarray(icon).astype(float); alpha = rgba[..., 3:] / 255
    fill, weight = rgba[..., :3] * (alpha > .9), (alpha > .9).astype(float)
    colour = np.where(alpha > .9, rgba[..., :3], 0)
    for _ in range(90):  # carry the edge colour outwards, so the rounded corner never samples empty pixels
        near = [np.roll(fill, s, a) for a in (0, 1) for s in (-1, 1)]; w = [np.roll(weight, s, a) for a in (0, 1) for s in (-1, 1)]
        total = sum(w); empty = (weight == 0) & (total > 0)
        fill = np.where(empty, sum(near) / np.maximum(total, 1), fill); weight = np.where(empty, 1, weight)
    colour = fill
    y, x = np.mgrid[0:S, 0:S] / (S - 1) * 2 - 1; q = np.maximum(np.abs(np.dstack([x, y])) - .52, 0); inner = smooth(np.hypot(q[..., 0], q[..., 1]), .45, .40)
    ground = np.median(colour[int(S * .06):int(S * .13), int(S * .3):int(S * .7)].reshape(-1, 3), axis=0)
    if k == 2:  # enamel: judge by hue, so the gloss on the pink does not count as artwork
        hsv = np.asarray(Image.fromarray(np.clip(colour, 0, 255).astype(np.uint8)).convert('HSV')).astype(float); hue = hsv[..., 0] / 255 * 360
        raised = np.maximum(smooth(abs((hue - 340 + 180) % 360 - 180), 13, 22), smooth(hsv[..., 1], 70, 45)) * inner
    elif k == 1:  # bronze on porcelain: the metal is the only thing with colour in it
        raised = smooth(colour.max(-1) - colour.min(-1), 28, 70) * inner
    else:  # bright metal on black
        raised = smooth(colour.mean(-1) - ground.mean(), 35, 75) * inner
    mask = Image.fromarray((raised * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))  # close pinholes in the brushed metal
    raised = np.asarray(mask) / 255
    warm = smooth(colour[..., 0] - colour[..., 2], 18, 70)
    metal = raised * {0: 1, 1: 1, 2: .35 + .65 * warm, 3: 1}[k]
    soft = lambda a, r: np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)))
    r, c = divmod(k, 2)
    sheet[r * S:(r + 1) * S, c * S:(c + 1) * S] = np.clip(colour, 0, 255)
    sheet[(r + 2) * S:(r + 3) * S, c * S:(c + 1) * S] = np.dstack([soft(raised, 2.2), soft(metal, .8), np.zeros((S, S), np.uint8)])
Image.fromarray(sheet).save(output, quality=88, method=6)
print(output, output.stat().st_size // 1024, 'KB')
