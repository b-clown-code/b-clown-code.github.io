#!/usr/bin/env python3
"""Check build output (or an exact Git commit tree) for private data."""
import argparse
import hashlib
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
# Metadata checks cannot find contact details printed inside a photo.
PRIVATE_PHOTO_SHA256S = {
    '527f08c5bc50da87bfbb7fd777bb133f489db6e85777e429a8fe5ae383a05e3d',
    'ac10c01cc460e6d8e257d32ae0b9426cbfd1e27c9b3ef9e29dfdbdb8358697d6',
}
PRIVATE_FILE_SHA256S = PRIVATE_PHOTO_SHA256S | {
    '4bdc3d679f7208f84ed218363fc101979abf71c797159034178e9d4b8f1ac059',  # old portfolio PDF
}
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


EXCLUSION_HEADERS = (
    '# unpublished draft content (never commit)',
    '# private, owner-only files (never commit)',
)


def private_exclusions():
    """Use the repository's draft and owner-only ignore sections as the exclusion list."""
    ignore = (ROOT / '.gitignore').read_text().splitlines()
    entries = []
    for header in EXCLUSION_HEADERS:
        try:
            start = ignore.index(header) + 1
        except ValueError:
            raise ValueError('owner-only exclusion section is missing')
        for line in ignore[start:]:
            line = line.strip()
            if line.startswith('#'):
                break
            if line:
                is_dir = line.endswith('/')
                entries.append((PurePosixPath(line.rstrip('/')), is_dir))
    if (PurePosixPath('scripts/scrub-private.txt'), False) not in entries:
        raise ValueError('private filter exclusion is missing')
    if (PurePosixPath('drafts'), True) not in entries:
        raise ValueError('drafts exclusion is missing')
    return entries


def is_excluded(path, exclusions):
    parts = tuple(p.lower() for p in path.parts)
    if not parts:
        return False
    dir_parts = set(parts[:-1])
    file_name = parts[-1]
    for ex_path, is_dir in exclusions:
        leaf = ex_path.name.lower()
        if is_dir:
            if leaf in dir_parts:
                return True
        elif file_name == leaf:
            return True
    return False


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
        if path.name.lower() in {'old-cartridge.jpg', 'old_site.pdf'} or hashlib.sha256(data).hexdigest() in PRIVATE_FILE_SHA256S:
            print('Private file found')
            bad += 1
        # Paths and matched values are deliberately omitted from diagnostics.
        if is_excluded(path, exclusions):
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
