#!/usr/bin/env python3
"""Line the English and Arabic recordings of each tape up, so switching the tapes' language mid-tape keeps the place.

Run from the site folder after re-recording a chapter (and re-measuring its sync in src/01-content.js):

    python3 tools/tape_marks.py

It reads each chapter's text and sync from src/01-content.js (through node), finds the pauses in audio/chapter-N.mp3 and
audio/ar/chapter-N.mp3 (ffmpeg's silencedetect) and writes src/01c-tape-marks.js, with per chapter and language:

  marks    the same points of the story in both recordings: the story's start (sync[0]), where each paragraph starts, and
           the last word (sync[1]). A paragraph starts at a pause near where the text's characters put it, and each
           paragraph keeps a steady English/Arabic length ratio; a small dynamic programme picks the pauses in both
           recordings together. Both texts need the same paragraphs (blank lines); otherwise only the ends are kept.
  phrases  where the voice starts again after each pause of 0.2 s or more (a little before it, so nothing is clipped).

It prints what it found (each paragraph's seconds in both languages, which should keep a similar ratio) so a bad match
shows. Needs ffmpeg and node.
"""
import json, math, itertools, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / '01c-tape-marks.js'

READ = r'''
const fs = require('fs'), vm = require('vm');
const ctx = { document: { documentElement: { lang: 'en' } }, localStorage: { getItem: () => null }, location: { search: '' }, navigator: { languages: [] } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[1], 'utf8') + '\n;globalThis.__S = STORY.map(c => ({ en: { text: c.text, sync: c.sync }, ar: c.ar ? { text: c.ar.text, sync: c.ar.sync } : null }));', ctx);
process.stdout.write(JSON.stringify(ctx.__S));
'''


def story():
    r = subprocess.run(['node', '-e', READ, str(ROOT / 'src' / '01-content.js')], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def pauses(path, d=0.18, thr=-40):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', f'silencedetect=noise={thr}dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', e)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', e)]
    return list(zip(st, en))


def phrases(P):  # where the voice comes back after a pause of 0.2 s or more, 80 ms early (inside the pause)
    return [round(max(a, b - .08), 2) for a, b in P if b - a >= .2]


def marks(E, A, PE_, PA_):
    """Paragraph starts in both recordings, chosen together (see the docstring)."""
    pe, pa = E['text'].split('\n\n'), A['text'].split('\n\n')
    (se, ee), (sa, ea) = E['sync'], A['sync']
    P = len(pe)
    if P != len(pa) or P < 2:
        print(f'   (the English and Arabic texts have {P} and {len(pa)} paragraphs: keeping only the start and the end)')
        return [se, ee], [sa, ea], None
    ce, ca = [len(p) for p in pe], [len(p) for p in pa]
    expE = [se + (ee - se) * sum(ce[:k]) / sum(ce) for k in range(1, P)]
    expA = [sa + (ea - sa) * sum(ca[:k]) / sum(ca) for k in range(1, P)]
    PE = [(b, b - a) for a, b in PE_ if a > se + .3 and b < ee - .3 and b - a >= .22]
    PA = [(b, b - a) for a, b in PA_ if a > sa + .3 and b < ea - .3 and b - a >= .22]
    R = math.log((ea - sa) / (ee - se))

    def cands(P_, ex):  # pauses within 5 s of where the text puts the paragraph, and "none found there" (penalised)
        return [(t, l, 0.0) for t, l in P_ if abs(t - ex) < 5] + [(ex, 0.0, 1.5)]

    def node_cost(e, a, k):  # near the expected place, at a long pause
        return ((e[0] - expE[k]) / 1.6) ** 2 + ((a[0] - expA[k]) / 1.6) ** 2 - 2.0 * (min(e[1], .8) + min(a[1], .8)) + e[2] + a[2]

    def edge_cost(pe_, pa_, ne, na):  # the paragraph between two boundaries: its Arabic/English length ratio vs the chapter's
        de, da = ne - pe_, na - pa_
        if de < .8 or da < .8:
            return 1e9
        return 6.0 * (math.log(da / de) - R) ** 2

    layers = [list(itertools.product(cands(PE, expE[k]), cands(PA, expA[k]))) for k in range(P - 1)]
    best = [{} for _ in layers]
    for i, (e, a) in enumerate(layers[0]):
        best[0][i] = (node_cost(e, a, 0) + edge_cost(se, sa, e[0], a[0]), None)
    for k in range(1, P - 1):
        for i, (e, a) in enumerate(layers[k]):
            nc = node_cost(e, a, k)
            opts = [(best[k - 1][j][0] + nc + edge_cost(p[0], q[0], e[0], a[0]), j) for j, (p, q) in enumerate(layers[k - 1]) if j in best[k - 1]]
            if opts:
                best[k][i] = min(opts)
    last = P - 2
    fin = min((best[last][i][0] + edge_cost(layers[last][i][0][0], layers[last][i][1][0], ee, ea), i) for i in best[last])
    path, i = [], fin[1]
    for k in range(last, -1, -1):
        path.append(layers[k][i])
        i = best[k][i][1]
    path.reverse()
    mE = [se] + [round(e[0] - .05, 2) for e, a in path] + [ee]
    mA = [sa] + [round(a[0] - .05, 2) for e, a in path] + [ea]
    return mE, mA, path


def js(v):
    return json.dumps(v)


def main():
    S = story()
    rows = []
    for c, ch in enumerate(S):
        n = c + 1
        en, ar = ROOT / 'audio' / f'chapter-{n}.mp3', ROOT / 'audio' / 'ar' / f'chapter-{n}.mp3'
        print(f'chapter {n}')
        if not en.exists():
            print('   no English recording: skipped')
            rows.append(None)
            continue
        PE = pauses(en)
        row = {'en': {'phrases': phrases(PE)}}
        if ch['ar'] and ar.exists() and ch['ar']['sync'] and ch['en']['sync']:
            PA = pauses(ar)
            mE, mA, path = marks(ch['en'], ch['ar'], PE, PA)
            row['en']['marks'], row['ar'] = mE, {'marks': mA, 'phrases': phrases(PA)}
            if path:
                for k, (e, a) in enumerate(path):
                    print(f'   ¶{k + 2}: en {e[0]:6.2f}{" (no pause there)" if e[2] else ""}   ar {a[0]:6.2f}{" (no pause there)" if a[2] else ""}')
            print('   paragraph seconds en/ar (ratio): ' + '  '.join(
                f'{mE[k + 1] - mE[k]:.1f}/{mA[k + 1] - mA[k]:.1f} ({(mA[k + 1] - mA[k]) / (mE[k + 1] - mE[k]):.2f})' for k in range(len(mE) - 1)))
        else:
            print('   no Arabic recording or sync: English phrases only')
        rows.append(row)

    body = []
    for c, row in enumerate(rows):
        if row is None:
            body.append('  null,')
            continue
        parts = []
        for l in ('en', 'ar'):
            if l in row:
                r = row[l]
                parts.append(f'    {l}: {{ ' + ', '.join(f'{k}: {js(r[k])}' for k in ('marks', 'phrases') if k in r) + ' },')
        body.append(f'  {{ // chapter {c + 1}\n' + '\n'.join(parts) + '\n  },')
    OUT.write_text(
        '// src/01c-tape-marks.js · Written by tools/tape_marks.py from the recordings in audio/ and audio/ar/: run it again after\n'
        '// re-recording a chapter. Per chapter (oldest first) and language, in seconds into the recording:\n'
        '// marks = the same points of the story in both recordings (its start, where each paragraph starts, the last word);\n'
        '// phrases = where the voice starts again after each pause. Switching the tapes\' language mid-tape maps the place through\n'
        '// the marks and starts the other voice at the start of that phrase (tapeAt and voiceTo, 33).\n'
        '// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.\n'
        'const TAPE_MARKS = [\n' + '\n'.join(body) + '\n];\n', encoding='utf-8')
    print(f'wrote {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    sys.exit(main())
