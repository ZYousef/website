#!/usr/bin/env python3
"""Build dist/ cleanly from source and package it into a Cloudflare Pages Direct Upload zip archive.

    python3 tools/archive.py                     # builds dist/ and writes zya-sa-cloudflare.zip
    python3 tools/archive.py path/to/output.zip  # writes to a custom path
    npm run archive                              # same as the default command

The generated .zip is ignored by Git so you can regenerate it anytime from source.
"""
import argparse
import pathlib
import shutil
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_OUTPUT = ROOT / 'zya-sa-cloudflare.zip'


def make_archive(output: pathlib.Path = DEFAULT_OUTPUT) -> pathlib.Path:
    sys.path.insert(0, str(ROOT))
    import build as site_build

    dist = ROOT / 'dist'
    if dist.exists():
        shutil.rmtree(dist)

    site_build.build()

    files = sorted(
        p for p in dist.rglob('*')
        if p.is_file() and not any(part.startswith('.') for part in p.relative_to(dist).parts)
    )
    assert files, 'dist/ is empty after build'

    output = output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    tmp = output.with_suffix(output.suffix + '.tmp')
    try:
        with zipfile.ZipFile(tmp, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for path in files:
                zf.write(path, arcname=path.relative_to(dist).as_posix())
        tmp.replace(output)
    finally:
        tmp.unlink(missing_ok=True)

    size_mb = output.stat().st_size / (1024 * 1024)
    try:
        label = output.relative_to(ROOT).as_posix()
    except ValueError:
        label = str(output)
    print(f'{label}  {size_mb:.2f} MB ({len(files)} files)')
    return output


def main() -> None:
    parser = argparse.ArgumentParser(description='Build dist/ from source and create the Cloudflare upload zip archive.')
    parser.add_argument('output', nargs='?', type=pathlib.Path, default=DEFAULT_OUTPUT, help='Output zip path (default: zya-sa-cloudflare.zip)')
    args = parser.parse_args()
    make_archive(args.output)


if __name__ == '__main__':
    main()
