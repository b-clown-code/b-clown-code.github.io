#!/usr/bin/env python3
"""Check build output (or an exact Git commit tree) for private data."""
import argparse
import io
import re
import subprocess
import sys
from pathlib import Path, PurePosixPath

from PIL import Image, UnidentifiedImageError

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
PRIVATE = ROOT / 'scripts' / 'scrub-private.txt'
BUILTIN = [r'ts\.net', r'192\.168\.', r'[/]mnt[/]', r'[/]home[/]']
PHONE = re.compile(r'(?<!\d)(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?!\d)')
IMAGE_EXT = {'.jpg', '.jpeg', '.png'}


LEXICON_SHARD = re.compile(r'(?:^|/)v10/lex/(?:lat|grc)/[^/]+\.json$')


def private_patterns():
    substrings = []
    words = []
    if PRIVATE.is_file():
        for line in PRIVATE.read_text().splitlines():
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            if line.startswith('word:'):
                words.append(line[5:])
            else:
                substrings.append(line)
    strict = [re.compile(p, re.I) for p in BUILTIN + [re.escape(s) for s in substrings if s]]
    word_only = [re.compile(r'\b' + re.escape(w) + r'\b', re.I) for w in words if w]
    return strict, word_only


def private_exclusions():
    """Use the repository's owner-only ignore section as the exclusion list."""
    ignore = (ROOT / '.gitignore').read_text().splitlines()
    try:
        start = ignore.index('# private, owner-only files (never commit)') + 1
    except ValueError:
        raise ValueError('owner-only exclusion section is missing')
    paths = []
    for line in ignore[start:]:
        line = line.strip()
        if line.startswith('#'):
            break
        if line:
            paths.append(line.rstrip('/'))
    if 'scripts/scrub-private.txt' not in paths:
        raise ValueError('private filter exclusion is missing')
    return paths


def commit_files(commit):
    # Resolve once so every subsequent read addresses exactly the same tree.
    tree = subprocess.check_output(['git', 'rev-parse', '--verify', '--end-of-options',
                                    commit + '^{tree}'], cwd=ROOT, stderr=subprocess.DEVNULL).decode().strip()
    entries = subprocess.check_output(['git', 'ls-tree', '-rz', '--full-tree', tree], cwd=ROOT)
    for entry in entries.split(b'\0'):
        if not entry:
            continue
        header, name = entry.split(b'\t', 1)
        mode, kind, oid = header.split()
        if kind != b'blob':
            continue
        data = subprocess.check_output(['git', 'cat-file', 'blob', oid.decode()], cwd=ROOT)
        yield name.decode('utf-8', 'surrogateescape'), data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--commit', help='scan the exact Git commit tree instead of dist/')
    args = parser.parse_args()
    try:
        exclusions = private_exclusions()
        if args.commit:
            files = list(commit_files(args.commit))
        else:
            if not DIST.is_dir():
                print('dist/ missing: run npm run build first')
                return 1
            files = [(p.relative_to(DIST).as_posix(), p.read_bytes())
                     for p in DIST.rglob('*') if p.is_file()]
    except (ValueError, OSError, subprocess.CalledProcessError):
        print('check:scrub FAILED: unable to read exclusions or requested input')
        return 1

    strict_patterns, word_patterns = private_patterns()
    bad = 0
    for name, data in files:
        path = PurePosixPath(name)
        # Paths and matched values are deliberately omitted from diagnostics.
        if (any(name == x or name.startswith(x + '/') for x in exclusions) if args.commit
                else any(path.name == PurePosixPath(x).name for x in exclusions)):
            print('Excluded owner-only file found'); bad += 1
        unicode_text = True
        try:
            text = data.decode('utf-8')
        except UnicodeDecodeError:
            text = data.decode('utf-8', errors='replace')
            unicode_text = False
        # Classical Latin/Greek dictionary shards legitimately contain ordinary headwords and glosses.
        active = strict_patterns if LEXICON_SHARD.search(name) else (strict_patterns + word_patterns)
        if any(rx.search(name) or rx.search(text) for rx in active):
            print('Forbidden text found')
            bad += 1
        if unicode_text and path.suffix.lower() != '.svg' and PHONE.search(text):
            print('Possible phone number found')
            bad += 1
        if path.suffix.lower() in IMAGE_EXT:
            try:
                with Image.open(io.BytesIO(data)) as im:
                    if im.getexif() or any('exif' in k.lower() or 'xmp' in k.lower() for k in im.info):
                        print('Image contains EXIF/XMP metadata'); bad += 1
            except (OSError, ValueError, SyntaxError, UnidentifiedImageError):
                print('Image could not be inspected'); bad += 1
    print('check:scrub', 'FAILED' if bad else f'ok ({len(files)} files)')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
