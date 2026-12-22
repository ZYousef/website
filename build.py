#!/usr/bin/env python3
"""Build the deployable site into dist/.

The first visit is what counts, so the site comes in pieces, each fetched when it's needed:

    index.html          the page, with its styles (src/site.css) inside: the still picture of the room and the bar show at once
    a/page.js           src/0*.js  the page itself: words, panels, text version, starting up. Works without anything below
    a/vendor/three-…    three.js, only the parts the room uses (tools/vendor.mjs)
    a/base.js           src/1*.js  the room: renderer, light, materials, walls and desk
    a/desk.js           src/2*.js  the things on the desk
    a/live.js           src/3*.js  what brings it to life: camera, tapes, sound, clicks, the frame loop
    a/city.js           src/4*.js  Jeddah outside the window, once the room is up
    a/cv.js             src/5*.js  the résumé viewer, with viewer.css, when it's opened
    a/…                 everything in assets/ (pictures, fonts, the baked light), under the same names

Files that share a first digit are joined in name order into one plain script, and all scripts share one scope. In dist/ every
file under a/ gets a hash of its contents in its name, so browsers may keep it for good (public/_headers says so) and still see
a change at once. audio/ and whatever is in public/ go along as they are.

    python3 build.py          # build dist/
    python3 dev.py            # or work on it live at http://localhost:8000

It needs only Python. With `npm install` done, esbuild also makes the scripts a third smaller, which is worth having before deploying.
"""
import base64, concurrent.futures, gzip, hashlib, html, io, json, pathlib, re, shutil, subprocess, sys, tempfile

root = pathlib.Path(__file__).resolve().parent
CODE = {'0': 'page.js', '1': 'base.js', '2': 'desk.js', '3': 'live.js', '4': 'city.js', '5': 'cv.js'}  # first digit of the names in src/ → the file they make


def joined(digit):
    """The src/ files whose names start with this digit, in name order, as one script."""
    js = ''.join(f.read_text(encoding='utf-8') for f in sorted((root / 'src').glob(digit + '*.js')))
    return js if js.startswith("'use strict'") else "'use strict';\n" + js


def page(hashes=None, blur=None, css=None):
    """index.html with the styles put inside, the list of hashed names, and the blurred first moments of the still pictures."""
    out = (root / 'index.html').read_text(encoding='utf-8')
    css = css or (root / 'src/site.css').read_text(encoding='utf-8')
    for mark, to in (('<link rel="stylesheet" href="src/site.css">', '<style>\n' + css.strip() + '\n</style>'),
                     ('{/*hashes*/}', json.dumps(hashes or {}, separators=(',', ':'))), ('{/*blur*/}', json.dumps(blur or {}, separators=(',', ':')))):
        assert out.count(mark) == 1, f'index.html must contain {mark} exactly once'
        out = out.replace(mark, to)
    return re.sub(r'(["(])a/([\w./-]+)(?=[")])', lambda m: m[1] + 'a/' + hashed(m[2], hashes or {}), out)  # fonts in the styles, page.js


def hashed(name, hashes):
    return re.sub(r'(\.\w+)$', rf'.{hashes[name]}\1', name) if name in hashes else name


def esbuild(kind, text):
    """Smaller code, same meaning (the names shared between the scripts stay). Without esbuild: the text as it is."""
    tool = root / 'node_modules/.bin/esbuild'
    if not tool.exists(): return text
    r = subprocess.run([str(tool), f'--loader={kind}', '--minify', '--charset=utf8', '--legal-comments=none', '--log-level=error', '--target=es2021' if kind == 'js' else '--target=chrome100,safari15,firefox100'], input=text, capture_output=True, text=True)
    if r.returncode: sys.exit(f'{kind}: esbuild stopped\n{r.stderr}')
    return r.stdout


def blurs():
    """Each still picture as a dozen blurred pixels (about 150 bytes), so the first paint already has the room's light and colours."""
    try: from PIL import Image
    except ImportError: return {}
    out = {}
    for f in sorted((root / 'assets/room').glob('still-*-en.webp')):
        im = Image.open(f).convert('RGB'); im.thumbnail((28, 28)); b = io.BytesIO(); im.save(b, 'WEBP', quality=30, method=6)
        out[f'room/{f.stem[:-3]}'] = base64.b64encode(b.getvalue()).decode()
    return out


def build():
    code = {name: joined(d) for d, name in CODE.items()}
    # catch syntax errors here rather than in the browser (needs Node; skipped if it isn't installed)
    if shutil.which('node'):
        for name, js in code.items():
            r = subprocess.run(['node', '--check', '-'], input=js, capture_output=True, text=True)
            if r.returncode: sys.exit(f'Syntax error in src/ ({name}; line numbers count through its files joined in order):\n' + r.stderr)
        # all the scripts share one scope, together with the names index.html puts on window: with the same name in two of them,
        # one script wouldn't run, or would quietly hide what the other needs
        given = sorted(set(re.findall(r'window\.(\w+) = ', (root / 'index.html').read_text(encoding='utf-8'))))
        r = subprocess.run(['node', '--check', '-'], input=f"'use strict'; let {', '.join(given)};\n" + ''.join(code.values()), capture_output=True, text=True)
        if r.returncode: sys.exit('The same name is used twice across src/ (or is one of these, which index.html sets: ' + ', '.join(given) + '):\n' + r.stderr)
    resume_pages(root)  # the résumé on the desk: its pages as pictures, redrawn when resume.pdf changes
    resume_words(root)  # and where its words sit, for the viewer's highlighter
    jobs = {**{n: ('js', js) for n, js in code.items()}, 'viewer.css': ('css', (root / 'src/viewer.css').read_text(encoding='utf-8')), 'site.css': ('css', (root / 'src/site.css').read_text(encoding='utf-8'))}
    with concurrent.futures.ThreadPoolExecutor() as pool: small = dict(zip(jobs, pool.map(lambda j: esbuild(*j), jobs.values())))
    css = small.pop('site.css'); files = {n: t.encode() for n, t in small.items()}
    for f in sorted((root / 'assets').rglob('*')):
        if f.is_file() and not f.name.startswith('.'): files[f.relative_to(root / 'assets').as_posix()] = f.read_bytes()
    hashes = {n: hashlib.sha256(b).hexdigest()[:8] for n, b in files.items() if 'LICENSE' not in n}

    dist = root / 'dist'
    if dist.exists(): shutil.rmtree(dist)
    for n, b in files.items(): to = dist / 'a' / hashed(n, hashes); to.parent.mkdir(parents=True, exist_ok=True); to.write_bytes(b)
    out = page(hashes, blurs(), css); (dist / 'index.html').write_text(out, encoding='utf-8')
    # the tape recordings (audio/chapter-N.mp3, and the Arabic ones in audio/ar/)
    audio = sorted(p.relative_to(root / 'audio').as_posix() for d in ('', 'ar') for p in (root / 'audio' / d).glob('chapter-*.mp3')) if (root / 'audio').is_dir() else []
    for name in audio: (dist / 'audio' / name).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(root / 'audio' / name, dist / 'audio' / name)
    # anything in public/ is served as it is, at the same path: public/resume.pdf → https://zya.sa/resume.pdf
    extra = []
    for f in sorted((root / 'public').rglob('*')) if (root / 'public').is_dir() else []:
        if f.is_file() and (not f.name.startswith('.')): to = dist / f.relative_to(root / 'public'); to.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(f, to); extra.append(f.relative_to(root / 'public').as_posix())

    kb = lambda b, zip=True: len(gzip.compress(b, 9) if zip else b) / 1024
    say = lambda n: f'{n} {kb(files[n], n.endswith((".js", ".css"))):.0f}'
    still = max((n for n in files if n.startswith('room/still-') and n.endswith('.avif')), key=lambda n: len(files[n]), default=None)
    first = [kb(out.encode()), *(kb(files[n], n.endswith('.js')) for n in ('page.js', 'fonts/handjet-latin.woff2', still) if n in files)]
    print(f'dist/  {len(files) + len(audio) + len(extra) + 1} files. As sent (KB, compressed): the first look {sum(first):.0f} (index.html {first[0]:.0f}, {say("page.js")}' + (f', the picture {len(files[still]) / 1024:.0f}' if still else '') + f'), then the room: {say("vendor/three-room.min.js")}, {say("base.js")}, {say("desk.js")}, {say("live.js")}; then {say("city.js")}')
    if audio or extra: print('       + ' + ', '.join([f'audio/ ({len(audio)} tapes)'] * bool(audio) + extra))
    if not (root / 'node_modules/.bin/esbuild').exists(): print('note: esbuild is missing, so the scripts are not minified (a third bigger). `npm install` once, then build again, before you deploy.')
    if not (dist / 'resume.pdf').exists(): print('note: no resume.pdf. The Resume links point to /resume.pdf; put the file in public/ before deploying.')


def resume_words(root):
    """public/resume.pdf → assets/cv/words.json: each page's lines of text, top to bottom, each with its height band and
    its words left to right ([x0, x1, text]), all in page widths like the viewer's marks. The highlighter follows these lines.
    Redone when resume.pdf is newer; needs pdftotext (poppler)."""
    pdf, out = root / 'public' / 'resume.pdf', root / 'assets/cv/words.json'
    if not pdf.exists() or (out.exists() and out.stat().st_mtime >= pdf.stat().st_mtime): return
    if not shutil.which('pdftotext'):
        print('note: resume.pdf changed but pdftotext (poppler) is missing, so the highlighter keeps the old word positions.'); return
    xml = subprocess.run(['pdftotext', '-bbox', str(pdf), '-'], capture_output=True, text=True, check=True).stdout
    pages = []
    for pm in re.finditer(r'<page width="([\d.]+)" height="[\d.]+">(.*?)</page>', xml, re.S):
        W = float(pm.group(1)); words = []
        for wm in re.finditer(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', pm.group(2)):
            x0, y0, x1, y1 = (float(v) / W for v in wm.groups()[:4]); words.append((x0, y0, x1, y1, html.unescape(wm.group(5))))
        lines = []  # a word joins the line it overlaps by more than half the smaller height (tab-aligned columns stay one line)
        for w in sorted(words, key=lambda w: ((w[1] + w[3]) / 2, w[0])):
            for L in lines:
                if min(L['y1'], w[3]) - max(L['y0'], w[1]) > .5 * min(w[3] - w[1], L['y1'] - L['y0']):
                    L['w'].append(w); L['y0'] = min(L['y0'], w[1]); L['y1'] = max(L['y1'], w[3]); break
            else: lines.append({'y0': w[1], 'y1': w[3], 'w': [w]})
        pages.append([{'y': [round(L['y0'], 4), round(L['y1'], 4)], 'w': [[round(w[0], 4), round(w[2], 4), w[4]] for w in sorted(L['w'])]}
                      for L in sorted(lines, key=lambda L: L['y0'])])
    out.write_text(json.dumps({'v': 1, 'pages': pages}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'words.json: {", ".join(f"{len(p)} lines" for p in pages)}')


def resume_pages(root):
    """public/resume.pdf → assets/cv/page-1.webp and page-2.webp: the pages lying on the desk folder (in English in every
    language), 2048 px across so they read when zoomed. Only redrawn when the PDF is newer than the pictures; needs pdftoppm
    (poppler) and Pillow. Without them the existing pictures stay, with a note."""
    pdf = root / 'public' / 'resume.pdf'
    if not pdf.exists(): return
    outs = [root / 'assets/cv' / f'page-{i}.webp' for i in (1, 2)]
    if all(o.exists() and o.stat().st_mtime >= pdf.stat().st_mtime for o in outs): return
    try:
        from PIL import Image
    except ImportError:
        print('note: resume.pdf changed, but Pillow is missing (pip install pillow), so the pages on the desk are not redrawn.'); return
    if not shutil.which('pdftoppm'):
        print('note: resume.pdf changed, but pdftoppm is missing (brew install poppler / apt install poppler-utils), so the pages on the desk are not redrawn.'); return
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['pdftoppm', '-r', '250', '-png', '-f', '1', '-l', '2', str(pdf), str(pathlib.Path(t) / 'p')], check=True)
        pngs = sorted(pathlib.Path(t).glob('p-*.png'))
        for o, f in zip(outs, pngs):
            im = Image.open(f).convert('RGB'); w = 2048
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(o, 'WEBP', quality=80, method=6)
        for o in outs[len(pngs):]: o.unlink(missing_ok=True)  # a one-page résumé: no second sheet picture
    print(f'resume pages redrawn: {", ".join(o.name for o in outs if o.exists())}')


if __name__ == '__main__':
    build()
