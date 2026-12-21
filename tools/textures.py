#!/usr/bin/env python3
"""The two surfaces that cover most of the room: python3 tools/textures.py   (needs numpy, scipy and Pillow)

assets/room/walnut.webp  the desk top and the sill: one long board, grain along x (2.4 m across the picture)
assets/room/lime.webp    limewash for the walls: soft clouds and brush marks around mid grey, repeats without a seam

They're drawn once here instead of in the visitor's browser, where making them took longer than downloading them.
"""
import pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd

out = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'room'
rng = np.random.default_rng(7)


def noise(h, w, sy, sx, wrap=False):
    """Smooth random field, sy × sx px features, about -1 to 1."""
    a = nd.gaussian_filter(rng.standard_normal((h, w)), (sy, sx), mode='wrap' if wrap else 'reflect')
    return a / (a.std() * 2.2)


def lerp(a, b, t): return a + (b - a) * t[..., None]


def walnut(w=2048, h=812):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    # growth rings cut lengthwise: long wavy lines that bunch up and open out, with one cathedral-shaped swell off centre
    warp = noise(h, w, 60, 420) * 46 + noise(h, w, 22, 150) * 9 + noise(h, w, 7, 60) * 2.2
    swell = 150 * np.exp(-((x - w * .66) / 560) ** 2) * np.tanh((y - h * .46) / 90)
    r = (y + warp + swell) / 26
    ring = r + .35 * np.sin(r * .37) + noise(h, w, 90, 300) * .8
    f = ring - np.floor(ring)
    late = np.clip(f, 0, 1) ** 2.6 * (1 - np.clip((f - .93) / .07, 0, 1))  # each ring darkens slowly, then starts light again
    fibre = noise(h, w, .8, 34) * .55 + noise(h, w, 1.6, 90) * .45
    tone = noise(h, w, 130, 520)
    v = np.clip(.52 - late * .42 + fibre * .13 + tone * .17, 0, 1)
    c = lerp(np.array([52, 28, 17.]), np.array([104, 63, 38.]), np.clip(v / .55, 0, 1))
    c = lerp(c, np.array([150, 102, 66.]), np.clip((v - .55) / .45, 0, 1))
    pores = nd.gaussian_filter((rng.random((h, w)) > .9965).astype(np.float32), (.55, 9)) * 14  # short dark pores along the grain
    c *= (1 - np.clip(pores, 0, 1) * .38)[..., None]
    return Image.fromarray(np.clip(c, 0, 255).astype(np.uint8))


def lime(n=512):
    cloud = noise(n, n, 46, 46, True) * .5 + noise(n, n, 17, 17, True) * .3 + noise(n, n, 6, 6, True) * .16
    brush = noise(n, n, 2.2, 26, True) * .22 + noise(n, n, 26, 2.2, True) * .22  # crossed brush strokes
    grit = noise(n, n, .8, .8, True) * .12
    a = .5 + (cloud + brush + grit) * .23
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'L').convert('RGB')


out.mkdir(parents=True, exist_ok=True)
for name, im, q in (('walnut', walnut(), 58), ('lime', lime(), 50)):
    f = out / f'{name}.webp'; im.save(f, 'WEBP', quality=q, method=6); print(f.relative_to(out.parent.parent), im.size, f'{f.stat().st_size / 1024:.0f} KB')
