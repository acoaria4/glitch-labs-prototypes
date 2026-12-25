"""Check the v6-c studio's public routes, downloads, documents and hosting identity.

The rules are the release rules in check-v5-release.py; only the places that name v5's own layout differ.

python scripts/check-v6-release.py --reference v1
python scripts/check-v6-release.py --production --root .cache/v6-rehearsal-XXXXXX --reference v1
"""
import argparse
import importlib.util
from pathlib import Path
from xml.etree import ElementTree

REPO = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('release', REPO / 'scripts' / 'check-v5-release.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)
require = release.require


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
    if args.production:
        release.check_sitemap(root, pages)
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
