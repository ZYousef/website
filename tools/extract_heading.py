# Usage: python3 tools/extract_heading.py <photo of the diploma> <out.png>, then save it as assets-src/diploma-heading.webp and run node tools/diplomas.mjs.
# Lift the green Thuluth heading off the diploma photo as a clean alpha mask (ink = opaque), for drawing in any colour.
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
src, out = sys.argv[1], sys.argv[2]
box = (560, 70, 2030, 320)
im = Image.open(src).convert('RGB').crop(box)
a = np.asarray(im).astype(np.float32) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
L = .3 * r + .59 * g + .11 * b
# paper level: a wide max filter (ink is darker than paper) smoothed, so lighting gradients and glass sheen cancel out
bg = nd.gaussian_filter(nd.maximum_filter(L, size=31), 12)
ratio = np.clip(L / np.maximum(bg, 1e-3), 0, 1.2)
ink = 1 - ratio                       # 0 on paper, ~.5+ on the green strokes
green = np.clip((g - (r + b) / 2) * 4, 0, 1)  # the ink is green: helps separate it from grey reflections
score = ink * (.6 + .8 * green)
alpha = np.clip((score - .10) / (.26 - .10), 0, 1)
alpha = alpha * alpha * (3 - 2 * alpha)
# drop specks: components smaller than 40 px of solid ink
lab, n = nd.label(alpha > .5)
sizes = nd.sum(np.ones_like(alpha), lab, range(1, n + 1))
keep = np.zeros(n + 1, bool); keep[1:] = sizes >= 40
H, W = alpha.shape  # anything cut by the crop edge is not the heading (the frame corner, the tops of the English line)
for k, sl in enumerate(nd.find_objects(lab), 1):
    if sl and (sl[0].start == 0 or sl[1].start == 0 or sl[0].stop >= H or sl[1].stop >= W): keep[k] = False
big = [sl[0].stop for k, sl in enumerate(nd.find_objects(lab), 1) if sl and keep[k] and sizes[k - 1] > 2500]
low = max(big)  # nothing of the heading starts below its lowest letter body (what's left there is the English line)
for k, sl in enumerate(nd.find_objects(lab), 1):
    if sl and sl[0].start > low - 4: keep[k] = False
mask = keep[lab]
mask = nd.binary_dilation(mask, iterations=2)
alpha = alpha * mask
# trim to the ink, with a small margin
ys, xs = np.where(alpha > .3)
y0, y1, x0, x1 = max(ys.min() - 6, 0), min(ys.max() + 6, alpha.shape[0]), max(xs.min() - 6, 0), min(xs.max() + 6, alpha.shape[1])
alpha = alpha[y0:y1, x0:x1]
A = Image.fromarray((alpha * 255).astype(np.uint8))
A = A.resize((A.width * 2, A.height * 2), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6))  # smoother edges at texture scale
rgba = Image.new('RGBA', A.size, (255, 255, 255, 0)); rgba.putalpha(A)
rgba.save(out, optimize=True)
prev = Image.new('RGB', A.size, (242, 239, 229)); prev.paste(Image.new('RGB', A.size, (44, 106, 53)), (0, 0), A); prev.save(out.replace('.png', '_preview.png'))
print('size', A.size, 'components kept', int(keep.sum()), 'of', n)
