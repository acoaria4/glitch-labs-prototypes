"""Validate the static catalog and version-local resource closure. Standard library only."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import url2pathname
import hashlib
import json
import os
import re

ROOT = Path(__file__).resolve().parents[1]
SKIP = {'.git', '.cache', '__pycache__'}


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path, self.ids, self.links, self.h1 = path, set(), [], 0
        self.base = None
        self.feed(path.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids, (self.path, 'duplicate ID', attrs['id'])
            self.ids.add(attrs['id'])
        self.h1 += tag == 'h1'
        if tag == 'base' and 'href' in attrs:
            assert self.base is None, (self.path, 'duplicate document base')
            self.base = attrs['href']
            return
        for key in ('href', 'src'):
            if attrs.get(key):
                navigation = tag == 'a' and key == 'href'
                canonical = tag == 'link' and attrs.get('rel', '').lower() == 'canonical'
                self.links.append((attrs[key], navigation, canonical))


def check_v1_backup(files):
    manifest = json.loads((ROOT / 'docs' / 'v1-migration.json').read_text(encoding='utf-8'))
    expected = {entry['target']: entry['target_sha256'] for entry in manifest['files']}
    assert len(expected) == len(manifest['files']), 'Duplicate v1 backup paths in manifest'
    actual = {p.relative_to(ROOT).as_posix() for p in files if p.is_relative_to(ROOT / 'v1') and p.is_file()}
    missing, extra = sorted(expected.keys() - actual), sorted(actual - expected.keys())
    assert not (missing or extra), f'v1 backup file set differs: missing={missing}, extra={extra}'
    for path, digest in expected.items():
        assert hashlib.sha256((ROOT / path).read_bytes()).hexdigest() == digest, f'v1 backup checksum differs: {path}'
    return len(expected)


def site_files():
    # Prune generated evidence before descending into it. The local Jury
    # gallery links to reports that may still be in the process of writing.
    for parent, directories, names in os.walk(ROOT):
        folder = Path(parent)
        directories[:] = [d for d in directories if d not in SKIP and not (folder == ROOT and d == '.jury')]
        for name in directories + names:
            if name not in SKIP:
                yield folder / name


files = list(site_files())
assert not any(p.is_symlink() for p in files), 'Keep versions independent: symbolic links are not allowed'
backup_count = check_v1_backup(files)
proofs = {ROOT / version / 'googleb368479d645c4aab.html' for version in ('v1', 'v5', 'v6-c')}
for proof in proofs:
    assert proof.read_bytes() == f'google-site-verification: {proof.name}'.encode('ascii'), proof
# Studio content fragments are checked in the context of the public pages generated from them.
fragments = ROOT / 'v1' / 'content'
pages = {p.resolve(): Page(p) for p in files if p.suffix == '.html' and p not in proofs and not p.is_relative_to(fragments)}
checked = 0
# These are previews. Search engines must not mistake them for theglitchlabs.com.
visible = [p.relative_to(ROOT).as_posix() for p in files if p.suffix == '.html' and p not in proofs and not re.search(r'<meta name="robots" content="noindex,nofollow">', p.read_text(encoding='utf-8'))]
assert not visible, f'Preview pages without noindex: {visible}'


def check_url(path, url, navigation=False, canonical=False, base=None):
    global checked
    parsed = urlsplit(url)
    if parsed.scheme or parsed.netloc:
        if canonical:
            assert parsed.scheme == 'https' and parsed.netloc, (path, 'invalid canonical URL', url)
        else:
            assert navigation or parsed.scheme == 'data', (path, 'external runtime resource', url)
        return
    assert not parsed.path.startswith('/'), (path, 'use portable relative paths', url)
    absolute = urljoin(urljoin(path.as_uri(), base or ''), url)
    target = Path(url2pathname(urlsplit(absolute).path)).resolve()
    assert target.is_relative_to(ROOT), (path, 'reference escapes repository', url)
    version = next((ROOT / part for part in path.relative_to(ROOT).parts[:1] if re.fullmatch(r'v\d+', part)), None)
    if version:
        archive_navigation = navigation and target.is_relative_to(ROOT / 'drafts')
        assert target.is_relative_to(version) or archive_navigation, (path, 'reference escapes version', url)
    if target.is_dir():
        target /= 'index.html'
    assert target.is_file(), (path, 'missing resource', url)
    if parsed.fragment and target in pages:
        assert unquote(parsed.fragment) in pages[target].ids, (path, 'missing fragment', url)
    checked += 1


for path, page in pages.items():
    assert page.h1 == 1, (path, 'expected one h1', page.h1)
    if page.base is not None:
        check_url(path, page.base)
    for url, navigation, canonical in page.links:
        check_url(path, url, navigation, canonical, page.base)
for path in files:
    if path.suffix == '.css':
        text = path.read_text(encoding='utf-8')
        for url in re.findall(r'url\(([^)]+)\)', text):
            check_url(path, url.strip(' \t\r\n\'"'))
        for url in re.findall(r'@import\s+[\'"]([^\'"]+)[\'"]', text):
            check_url(path, url)
print(f'PASS: {backup_count} v1 backup checksums, {len(pages)} pages, {checked} local references, unique IDs, fragments, and version isolation.')
