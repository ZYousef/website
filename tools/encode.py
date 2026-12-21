"""Make the pictures the site ships, as AVIF and as WebP (for browsers without AVIF), out of the PNGs the other tools drew.
Needs Pillow 11.3 or newer: pip install -U Pillow.
They call it like this: python3 tools/encode.py <folder with the PNGs and jobs.json: [[name, width, height], …]> <assets/room>"""
import concurrent.futures, json, pathlib, sys
from PIL import Image, features

QUALITY = {'still': (52, 74), 'view': (46, 70), 'walnut': (34, 40), 'lime': (40, 50), 'light': (58, 78), 'diploma': (48, 72)}  # by the first word of the name: AVIF, WebP


def write(im, out, name):
    """One picture, twice. Returns what to print."""
    avif, webp = QUALITY[name.split('-')[0]]; grey = im.mode == 'L'; made = []
    for kind, o in (('avif', {'quality': avif, 'speed': 4, 'subsampling': '4:0:0' if grey else '4:2:0'}), ('webp', {'quality': webp, 'method': 6})):
        f = pathlib.Path(out) / f'{name}.{kind}'; (im if kind == 'avif' or not grey else im.convert('RGB')).save(f, **o); made.append(f'{f.name} {f.stat().st_size / 1024:.0f} KB')
    return f'{im.width} x {im.height}: ' + ', '.join(made)


def job(a):
    src, out, (name, *size) = a; im = Image.open(pathlib.Path(src) / f'{name}.png').convert('L' if name in ('light', 'lime') else 'RGB')
    return write(im.resize(size, Image.LANCZOS) if size and tuple(size) != im.size else im, out, name)


if not features.check('avif'): sys.exit('This Pillow cannot write AVIF: pip install -U Pillow')
if __name__ == '__main__':
    src, out = sys.argv[1:3]
    with concurrent.futures.ProcessPoolExecutor(2) as pool:
        for line in pool.map(job, [(src, out, j) for j in json.loads((pathlib.Path(src) / 'jobs.json').read_text())]): print(line)
