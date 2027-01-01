"""Check the v6-c studio's public routes, downloads, documents and hosting identity.

The rules are the release rules in check-v5-release.py; only the places that name v5's own layout differ.

python scripts/check-v6-release.py --reference v1
python scripts/check-v6-release.py --production --root .cache/v6-rehearsal-XXXXXX --reference v1
"""
import argparse
import hashlib
import importlib.util
import json
import re
from pathlib import Path
from xml.etree import ElementTree

REPO = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('release', REPO / 'scripts' / 'check-v5-release.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)
require = release.require

LASTING = re.compile(r'assets/(share/|studio-favicon\.ico$|touch-icon\.png$|icon-\w+\.png$)')  # known by name elsewhere


def check_phone_icons(root):
    manifest = json.loads((root / 'site.webmanifest').read_text(encoding='utf-8'))
    require(manifest['name'] == 'gLitCh Labs' and manifest['icons'], 'site.webmanifest: name or icons')
    for name in ['assets/touch-icon.png', *(icon['src'] for icon in manifest['icons'])]:
        require((root / name).is_file(), f'{name}: missing phone icon')


def check_app_facts(pages):
    for app in release.RESOURCES:
        page = pages[f'{app}/index.html']
        facts = [node for node in page.structured_data if node.get('@type') == 'MobileApplication']
        require(len(facts) == 1, f'{app}: one set of app details for search engines')
        require(facts[0]['url'] == page.canonical and facts[0]['description'] == page.meta['description']
                and set(facts[0]['installUrl']) == page.stores(), f'{app}: app details differ from the page')


def check_published_names(root, pages):
    """Every script, style sheet and picture on the live site is named after its contents, and is really there."""
    sources = [root / path for path in pages]
    seen = set()
    while sources:
        source = sources.pop()
        text = source.read_text(encoding='utf-8')
        found = re.findall(r'''["'(]((?:\.{0,2}/)*(?:assets/[\w./-]+|[\w.-]+\.(?:js|css)))["')]''', text)
        for name in found:
            # Scripts name pictures from the top folder, where the scripts and style sheets also live.
            target = (root / name.lstrip('/') if name.startswith('/') else source.parent / name).resolve()
            require(target.is_file() and target.is_relative_to(root), f'{source.relative_to(root)}: missing {name}')
            path = target.relative_to(root).as_posix()
            if path in seen:
                continue
            seen.add(path)
            if not LASTING.match(path):
                require(re.search(r'\.[0-9a-f]{10}\.\w+$', path), f'{source.relative_to(root)}: {path} has no mark')
                if path.startswith('assets/') or path.endswith('.css'):
                    mark = hashlib.sha256(target.read_bytes()).hexdigest()[:10]
                    require(f'.{mark}.' in path, f'{path}: the mark does not match the contents')
            if path.endswith(('.js', '.css')):
                sources.append(target)
    require(any(path.startswith('app.') for path in seen) and any('satin-tall.' in path for path in seen), 'Live site: no table')


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--root', type=Path, default=REPO / 'v6-c', help='Directory holding the built studio')
    parser.add_argument('--production', action='store_true', help='Expect production metadata in a staged build')
    parser.add_argument('--reference', type=Path, help='Also compare published pages to this release checkout')
    args = parser.parse_args()
    root = args.root.resolve()
    for name, expected in release.IDENTITY.items():
        require((root / name).read_bytes() == expected, f'{name}: incorrect public hosting file')
    pages = {path: release.Page(root / path) for path in sorted(release.ROUTES | {'404.html'})}
    for path, page in pages.items():
        release.check_metadata(page, path, release.PRODUCTION, args.production, root)
        require(page.velvett_links and all(classes == {'velvett'} for classes in page.velvett_links), f'{path}: Velvett link')
    release.check_studio_identity(pages['index.html'])
    check_phone_icons(root)
    check_app_facts(pages)
    if args.production:
        release.check_sitemap(root, pages)
        check_published_names(root, pages)
    for path in release.DOCUMENTS:
        require(pages[path].article_text and 'content' in pages[path].ids, f'{path}: public article')
        require(release.RETIRED_TRACKERS.keys().isdisjoint(pages[path].links), f'{path}: retired issue tracker')
    require('account-deletion' in pages['expenses/privacy.html'].ids, 'Expenses: privacy deletion bookmark')
    require({'studio', 'home', *release.RESOURCES} <= pages['index.html'].ids.keys(), 'Home: legacy bookmarks')
    for app in release.RESOURCES:
        release.check_product(app, pages, release.PRODUCTION)
    release.check_invite(pages[release.INVITE], root)
    if args.reference:
        release.compare_reference(args.reference.resolve(), root, pages)
    print(f'PASS: {len(release.ROUTES)} public pages and 404 ({"production rehearsal" if args.production else "preview"}'
          f'{", compared with " + args.reference.name if args.reference else ""}).')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, ElementTree.ParseError) as error:
        raise SystemExit(f'FAIL: {error}')
