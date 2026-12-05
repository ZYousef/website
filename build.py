#!/usr/bin/env python3
"""Build the deployable site into dist/.

The code lives in src/: numbered files that are joined, in name order, into one JavaScript module (they share one scope,
so a name defined in one file is visible in the files after it). index.html loads that module as app.js plus the classic
scripts in assets/ (the captured sulala.app screens and the diploma heading). This writes dist/index.html with everything
inlined, and copies the tape recordings to dist/audio/, so dist/ is the whole site.

    python3 build.py          # build dist/
    python3 dev.py            # or work on it live at http://localhost:8000 (rebuilds the module on every refresh)
"""
import html, json, pathlib, re, shutil, subprocess, sys, tempfile

root = pathlib.Path(__file__).resolve().parent


def module_source():
    """The site's JavaScript: every src/*.js file, in name order, as one module."""
    files = sorted((root / 'src').glob('*.js'))
    assert files, 'src/ has no .js files'
    return ''.join(f.read_text(encoding='utf-8') for f in files)


def build():
    html = (root / 'index.html').read_text(encoding='utf-8')
    app = module_source()
    module = '<script type="module" src="app.js"></script>'
    assert html.count(module) == 1, 'index.html must load app.js exactly once'
    assert '</script' not in app, 'a literal </script in the JS would end the inline tag early'
    out = html.replace(module, '<script type="module">\n' + app + '\n</script>')
    # classic scripts with the bundled pictures (assets/sulala.js: the app screens, assets/diploma.js: the degree heading)
    for name in re.findall(r'<script src="(assets/[\w-]+\.js)"></script>', html):
        js = (root / name).read_text(encoding='utf-8')
        assert '</script' not in js, f'{name}: a literal </script would end the inline tag early'
        out = out.replace(f'<script src="{name}"></script>', '<script>\n' + js + '\n</script>')
    dist = root / 'dist'
    dist.mkdir(exist_ok=True)
    (dist / 'index.html').write_text(out, encoding='utf-8')
    # dist/ is the whole site: the page and the tape recordings (audio/chapter-N.mp3, and the Arabic ones in audio/ar/)
    audio = sorted(str(p.relative_to(root / 'audio')) for d in ('', 'ar') for p in (root / 'audio' / d).glob('chapter-*.mp3')) if (root / 'audio').is_dir() else []
    for name in audio:
        (dist / 'audio' / name).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(root / 'audio' / name, dist / 'audio' / name)
    resume_pages(root)  # the résumé on the desk: its pages as pictures, redrawn when resume.pdf changes
    resume_words(root)  # and where its words sit, for the viewer's highlighter
    # anything in public/ is served as it is, at the same path: public/resume.pdf → https://zya.sa/resume.pdf
    extra = []
    if (root / 'public').is_dir():
        for f in sorted((root / 'public').rglob('*')):
            if f.is_file() and not f.name.startswith('.'):
                to = dist / f.relative_to(root / 'public'); to.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(f, to); extra.append(str(f.relative_to(root / 'public')))
    # catch syntax errors here rather than in the browser (needs Node; skipped if it isn't installed)
    if shutil.which('node'):
        tmp = dist / '.check.mjs'; tmp.write_text(app, encoding='utf-8')
        r = subprocess.run(['node', '--check', str(tmp)], capture_output=True, text=True); tmp.unlink()
        if r.returncode: sys.exit('Syntax error in src/ (line numbers count through all the files joined in order):\n' + r.stderr)
    vendor = [e for e in extra if e.startswith('vendor/')]; extra = [e for e in extra if not e.startswith('vendor/')] + ([f'vendor/ ({len(vendor)} files: three.js, pdf-lib)'] if vendor else [])
    print(f"dist/index.html  {len(out.encode()) / 1024:.0f} KB" + (f"  (+ audio/: {', '.join(audio)})" if audio else '') + (f"  (+ {', '.join(extra)})" if extra else ''))
    if not (dist / 'resume.pdf').exists(): print('note: no resume.pdf. The Resume links point to /resume.pdf; put the file in public/ before deploying.')



def resume_words(root):
    """public/resume.pdf → public/resume-words.json: each page's lines of text, top to bottom, each with its height band and
    its words left to right ([x0, x1, text]), all in page widths like the viewer's marks. The highlighter follows these lines.
    Redone when resume.pdf is newer; needs pdftotext (poppler)."""
    pdf, out = root / 'public' / 'resume.pdf', root / 'public' / 'resume-words.json'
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
    print(f'resume-words.json: {", ".join(f"{len(p)} lines" for p in pages)}')


def resume_pages(root):
    """public/resume.pdf → public/resume-1.webp and resume-2.webp: the pages lying on the desk folder (in English in every
    language), 2048 px across so they read when zoomed. Only redrawn when the PDF is newer than the pictures; needs pdftoppm
    (poppler) and Pillow. Without them the existing pictures stay, with a note."""
    pdf = root / 'public' / 'resume.pdf'
    if not pdf.exists(): return
    outs = [root / 'public' / f'resume-{i}.webp' for i in (1, 2)]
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
