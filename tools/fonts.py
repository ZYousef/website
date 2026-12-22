#!/usr/bin/env python3
"""The site's fonts, cut down to the letters it needs: python3 tools/fonts.py  (after npm install; needs pip install fonttools brotli)

Writes assets/fonts/*.woff2, which are committed, so building the site needs none of this. Handjet (a variable font drawn on a grid, for
the headings, the keys and everything on the TV) and IBM Plex Sans with IBM Plex Sans Arabic (the text), all under the SIL Open
Font License. Latin keeps the letters of English and of western European names; Arabic keeps the Arabic language's own letters,
without the extra ones of Persian or Urdu. A character that isn't in here falls back to the system's own font.
"""
import copy, pathlib, shutil
from fontTools import subset
from fontTools.ttLib.tables import otTables

root = pathlib.Path(__file__).resolve().parent.parent
src, out = root / 'node_modules', root / 'assets' / 'fonts'
LATIN = [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x131, 0x152, 0x153, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2190, 0x2192, 0x2212, 0x20AC]
ARABIC = [0x20, 0xA0, 0xAB, 0xBB, 0x60C, 0x61B, 0x61F, *range(0x621, 0x653), *range(0x660, 0x66E), 0x670, 0x200C, 0x200D, 0x200E, 0x200F]
FORMS = [*range(0xFE70, 0xFE75), *range(0xFE76, 0xFEFD)]  # the letters' joined shapes under numbers of their own, for a text engine that can't use the joining rules
FONTS = {
    'handjet-latin': ('@fontsource-variable/handjet/files/handjet-latin-wght-normal.woff2', LATIN),
    'handjet-arabic': ('@fontsource-variable/handjet/files/handjet-arabic-wght-normal.woff2', ARABIC + FORMS),
    'plex-latin-400': ('@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2', LATIN),
    'plex-latin-600': ('@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2', LATIN),
    'plex-arabic-400': ('@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2', ARABIC),
    'plex-arabic-600': ('@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2', ARABIC),
}

def list_arabic(f):
    """Handjet has the rules that join Arabic letters, but doesn't list them under Arabic. Chrome and Firefox use them all the same;
    Apple's text engine (Safari, and every browser on an iPhone) doesn't, and there each letter stood alone. So list them, and put the
    rule for lam and alif after the letters' joined shapes it is made from, the order an engine may count on."""
    for tag in ('GSUB', 'GPOS'):
        t = f[tag].table; scripts = t.ScriptList.ScriptRecord; plain = next(r for r in scripts if r.ScriptTag == 'DFLT')
        if not any(r.ScriptTag == 'arab' for r in scripts):
            arab = otTables.ScriptRecord(); arab.ScriptTag, arab.Script = 'arab', copy.deepcopy(plain.Script); t.ScriptList.ScriptRecord = [plain, arab]
    t = f['GSUB'].table; first = {r.FeatureTag: r.Feature.LookupListIndex for r in t.FeatureList.FeatureRecord}
    order = [i for k in ('ccmp', 'init', 'medi', 'fina', 'rlig') for i in first[k]]; assert sorted(order) == list(range(len(t.LookupList.Lookup))), 'Handjet has rules this does not know'
    t.LookupList.Lookup = [t.LookupList.Lookup[i] for i in order]
    for r in t.FeatureList.FeatureRecord: r.Feature.LookupListIndex = [order.index(i) for i in r.Feature.LookupListIndex]

out.mkdir(parents=True, exist_ok=True)
for name, (file, chars) in FONTS.items():
    o = subset.Options(); o.flavor = 'woff2'; o.hinting = False; o.desubroutinize = True; o.notdef_outline = True; o.name_IDs = [0, 1, 2, 13, 14]
    o.layout_features = ['ccmp', 'locl', 'mark', 'mkmk', 'kern', 'liga', 'rlig', 'calt', 'init', 'medi', 'fina', 'isol', 'rclt']
    f = subset.load_font(str(src / file), o); s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(f)
    if name == 'handjet-arabic': list_arabic(f)
    subset.save_font(f, str(out / f'{name}.woff2'), o)
    print(f'{name}.woff2  {(src / file).stat().st_size / 1024:.1f} KB → {(out / (name + ".woff2")).stat().st_size / 1024:.1f} KB')
for name, package in {'handjet': '@fontsource-variable/handjet', 'plex': '@fontsource/ibm-plex-sans'}.items(): shutil.copyfile(src / package / 'LICENSE', out / f'{name}-LICENSE')  # (the licence travels with the fonts)
