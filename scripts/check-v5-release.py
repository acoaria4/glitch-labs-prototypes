"""Check the studio's public routes, downloads, documents and hosting identity."""
import argparse
import hashlib
import json
import os
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree


REPO = Path(__file__).resolve().parents[1]
TESTER_URL = 'https://acoaria4.github.io/glitch-labs-prototypes/v5/'
PRODUCTION = 'https://theglitchlabs.com/'
EMAIL = 'hello@theglitchlabs.com'
RETIRED_EMAIL = 'glitchlabsio@gmail.com'
GOOGLE = 'googleb368479d645c4aab.html'
IDENTITY = {
    'CNAME': b'theglitchlabs.com',
    '.nojekyll': b'',
    GOOGLE: f'google-site-verification: {GOOGLE}'.encode('ascii'),
}
RESOURCES = {
    'expenses': ('support', 'privacy', 'delete-account'),
    'aura': ('support', 'privacy', 'terms', 'data-controls'),
    'lumen': ('support', 'privacy', 'terms', 'data-controls', 'delete-account'),
}
INVITE = 'expenses/invite.html'
DOCUMENTS = {f'{app}/{name}.html' for app, names in RESOURCES.items() for name in names} | {INVITE}
ROUTES = {'index.html', 'about.html', 'contact.html'} | DOCUMENTS | {
    f'{app}/{page}' for app in RESOURCES for page in ('index.html', 'get/index.html')
}
STORE_HOSTS = {'play.google.com', 'apps.apple.com', 'testflight.apple.com'}

# v1 remains immutable. Pin the replacement Expenses articles independently of
# the build inputs, including the order and destinations of links. Review each
# changed article before updating a digest. Keep checking all archived anchors.
EXPENSES_ARTICLES = {
    'expenses/delete-account.html': '5d069b3e6b38497cedd66235bdc210d8bb81d028e072cbc1170dc92a7b51b040',
    'expenses/invite.html': '6df8f1f37aa0f4081369cc9f539fd64995b9a6bec0d2eccab0d5723a22697730',
    'expenses/privacy.html': 'eb1eefc949818d05dd75be8d7f54ae4d55a5155dc05dde45f14f2f634738b1cd',
    'expenses/support.html': 'd656fc831812b3329c4e10178b2daeeaceaf2fc5c647270a602132c5a3ddefdd',
}

# Other archived articles retain their original text with the support edits below.
SUPPORT_EDITS = {
    'aura/support.html': [
        ('You can also report an issue on GitHub . Keep personal information out of public reports.', ''),
    ],
    'lumen/support.html': [
        ('You can also open a GitHub issue for a non-sensitive bug report. '
         'Keep account details, names, photos and other personal information out of public posts.',
         'Remove names, photos and account details from screenshots.'),
    ],
}
RETIRED_TRACKERS = {
    'https://github.com/acoaria4/expenses-by-glitchlabs/issues': None,
    'https://github.com/acoaria4/aura/issues': None,
    'https://github.com/acoaria4/lumen/issues': None,
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.meta, self.links, self.scripts = {}, {}, [], []
        self.velvett_links = []
        self.structured_data = []
        self.in_json_ld = False
        self.title, self.canonical = '', ''
        self.article_text, self.article_links = [], []
        self.in_title = self.in_article = self.in_details = False
        self.has_noscript = False
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids[a['id']] = a
        if tag == 'title':
            self.in_title = True
        elif tag == 'meta':
            self.meta[a.get('property', a.get('name'))] = a.get('content', '')
        elif tag == 'link' and a.get('rel') == 'canonical':
            self.canonical = a['href']
        elif tag == 'script' and 'src' in a:
            self.scripts.append(a['src'])
        elif tag == 'script' and a.get('type') == 'application/ld+json':
            self.in_json_ld = True
        elif tag == 'article' and a.get('id') == 'content':
            self.in_article = True
        elif tag == 'details' and self.in_article:
            self.in_details = True
        elif tag == 'a' and 'href' in a:
            self.links.append(a['href'])
            if a['href'] == 'https://velvett.studio/':
                self.velvett_links.append(set(a.get('class', '').split()))
            if self.in_article and not self.in_details:
                self.article_links.append(a['href'])
        elif tag == 'noscript':
            self.has_noscript = True

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        elif tag == 'script':
            self.in_json_ld = False
        elif tag == 'article':
            self.in_article = False
        elif tag == 'details':
            self.in_details = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_json_ld:
            self.structured_data.append(json.loads(data))
        if self.in_article and not self.in_details:
            self.article_text.extend(data.split())

    def stores(self):
        return {url for url in self.links if urlsplit(url).hostname in STORE_HOSTS}


def check_metadata(page, path, base, production, root):
    expected = urljoin(base, path.removesuffix('index.html'))
    require(RETIRED_EMAIL not in (root / path).read_text(encoding='utf-8'), f'{path}: use {EMAIL}')
    require(page.canonical == page.meta.get('og:url') == expected, f'{path}: canonical or share URL')
    for name in ('title', 'description', 'image'):
        value = page.meta.get('og:' + name)
        require(value and value == page.meta.get('twitter:' + name), f'{path}: social {name}')
    require(page.title == page.meta['og:title'], f'{path}: title differs from share title')
    require(page.meta.get('description') == page.meta['og:description'], f'{path}: description differs from share description')
    image = page.meta['og:image']
    require(image.startswith(base) and (root / image[len(base):]).is_file(), f'{path}: share image')
    indexable = production and path not in (INVITE, '404.html')
    robots = {s.strip() for s in page.meta.get('robots', '').lower().split(',')}
    require(robots == ({'index', 'follow'} if indexable else {'noindex', 'nofollow'}), f'{path}: robots')


def check_studio_identity(home):
    graph = {node['@type']: node for block in home.structured_data if block.get('@context') == 'https://schema.org'
             for node in block.get('@graph', [])}
    for kind in ('Organization', 'WebSite'):
        node = graph.get(kind, {})
        require(node.get('url') == home.canonical and node.get('name') == home.meta['og:site_name'],
                f'Collection: {kind} name or URL')
    require(graph['WebSite'].get('publisher', {}).get('@id') == graph['Organization']['@id'],
            'Collection: site publisher must reference the studio')


def check_product(app, pages, base):
    landing = pages[f'{app}/index.html']
    get = pages[f'{app}/get/index.html']
    targets = landing.stores()
    hosts = {urlsplit(url).hostname for url in targets}
    require(len(targets) == 2 and 'play.google.com' in hosts and len(hosts) == 2
            and all(urlsplit(url).scheme == 'https' for url in targets) and targets == get.stores(),
            f'{app}: Android and iOS destinations on landing and get pages')
    require({'download', 'details', 'product-title'} <= landing.ids.keys(), f'{app}: landing bookmarks')
    require({'download', 'product-title'} <= get.ids.keys(), f'{app}: get bookmarks')
    for page, path in ((landing, f'{app}/'), (get, f'{app}/get/')):
        links = {urljoin(base + path, href) for href in page.links}
        for name in RESOURCES[app]:
            require(urljoin(base, f'{app}/{name}.html') in links, f'{path}: missing local {name} link')
    deletion = 'data-controls' if app == 'aura' else 'delete-account'
    label = 'AURA' if app == 'aura' else app.title()
    support = f'mailto:{EMAIL}?subject={label}%20support'
    require(support in pages[f'{app}/support.html'].article_links, f'{app}: support email')
    email = f'mailto:{EMAIL}?subject={label}%20account%20deletion%20request'
    require(email in pages[f'{app}/{deletion}.html'].links, f'{app}: private deletion request link')


def check_invite(page, root):
    require({'open-invite', 'invite-message'} <= page.ids.keys(), f'{INVITE}: invitation controls')
    require(page.ids['open-invite'].get('aria-disabled') == 'true' and 'href' not in page.ids['open-invite'],
            f'{INVITE}: invitation must wait for a token')
    require(page.has_noscript and page.meta.get('referrer') == 'no-referrer', f'{INVITE}: fallback or referrer')
    require('support.html' in page.links and any(url in ('get/index.html', 'get/') for url in page.links),
            f'{INVITE}: install and support fallbacks')
    scripts = [(root / 'expenses' / source).read_text(encoding='utf-8') for source in page.scripts]
    require(any('com.glitchlabs.expenses://invite/' in script for script in scripts),
            f'{INVITE}: Expenses deep-link handler')


def compare_reference(reference, root, pages):
    public = set(reference.glob('*.html'))
    for app in RESOURCES:
        public.update((reference / app).rglob('*.html'))
    paths = {p.relative_to(reference).as_posix() for p in public} - {GOOGLE, '404.html'}
    require(paths == ROUTES, f'Release route inventory changed: {sorted(paths ^ ROUTES)}')
    for name in IDENTITY:
        require((root / name).read_bytes() == (reference / name).read_bytes(), f'{name}: differs from release')
    for path in sorted(ROUTES):
        old, new = Page(reference / path), pages[path]
        if path in DOCUMENTS or path in ('about.html', 'contact.html'):
            require(old.ids.keys() <= new.ids.keys(), f'{path}: missing release IDs {old.ids.keys() - new.ids.keys()}')
        if path in EXPENSES_ARTICLES:
            article = json.dumps([new.article_text, new.article_links]).encode()
            digest = hashlib.sha256(article).hexdigest()
            require(digest == EXPENSES_ARTICLES[path],
                    f'{path}: review changed wording or links before updating the article digest ({digest})')
        elif path in DOCUMENTS:
            wording = ' '.join(old.article_text).replace(RETIRED_EMAIL, EMAIL)
            links = [link.replace(RETIRED_EMAIL, EMAIL) for link in old.article_links]
            if path in SUPPORT_EDITS:
                for original, replacement in SUPPORT_EDITS[path]:
                    wording = wording.replace(original, replacement, 1)
                links = [RETIRED_TRACKERS.get(link, link) for link in links]
                links = [link for link in links if link is not None]
            require(wording and wording.split() == new.article_text, f'{path}: release article wording')
            require(links == new.article_links, f'{path}: release article destinations')
        if path.endswith('/get/index.html'):
            require(old.stores() == new.stores(), f'{path}: release store destinations')


def check_sitemap(root, pages):
    sitemap = ElementTree.parse(root / 'sitemap.xml')
    urls = [node.text for node in sitemap.findall('s:url/s:loc', {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'})]
    expected = {pages[path].canonical for path in ROUTES if path != INVITE}
    require(len(urls) == len(expected) and set(urls) == expected, 'Sitemap must list each public canonical URL once')
    robots = (root / 'robots.txt').read_text(encoding='utf-8').splitlines()
    require(f'Sitemap: {PRODUCTION}sitemap.xml' in robots, 'Missing production sitemap in robots.txt')


def report_source_revisions():
    # The promotion job runs in Releases but checks out this repository at the
    # approved commit. Report the tester branch separately from that checkout.
    summary = os.environ.get('GITHUB_STEP_SUMMARY')
    if not summary:
        return

    def revision(*args):
        try:
            result = subprocess.run(['git', *args], cwd=REPO, capture_output=True,
                                    text=True, check=True, timeout=10)
        except (OSError, subprocess.SubprocessError):
            return 'unavailable'
        return result.stdout.partition('\t')[0].strip() or 'unavailable'

    source = revision('rev-parse', 'HEAD')
    tester = revision('ls-remote', '--refs', 'origin', 'refs/heads/main')
    with Path(summary).open('a', encoding='utf-8') as output:
        print('### Studio revisions\n', file=output)
        print(f'- Production build source `{source}`', file=output)
        print(f'- [Tester branch]({TESTER_URL}) (`main`) `{tester}`', file=output)
        if source != tester:
            print('\nVerify the preview revision before comparing the two sites.', file=output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=REPO / 'v5', help='Directory holding the built studio')
    parser.add_argument('--production', action='store_true', help='Expect production metadata in a staged build')
    parser.add_argument('--reference', type=Path, help='Also compare published pages to this release checkout')
    args = parser.parse_args()
    root = args.root.resolve()
    for name, expected in IDENTITY.items():
        require((root / name).read_bytes() == expected, f'{name}: incorrect public hosting file')
    pages = {path: Page(root / path) for path in sorted(ROUTES | {'404.html'})}
    for path, page in pages.items():
        check_metadata(page, path, PRODUCTION, args.production, root)
    check_studio_identity(pages['index.html'])
    if args.production:
        check_sitemap(root, pages)
    for path in ['index.html', 'about.html', *(f'{app}/index.html' for app in RESOURCES)]:
        expected = [{'studio-velvett'}] if path == 'about.html' else [{'collection-velvett'}, {'index-item', 'index-velvett'}]
        require(pages[path].velvett_links == expected, f'{path}: Velvett links')
    for path in DOCUMENTS:
        require(pages[path].article_text and 'content' in pages[path].ids, f'{path}: public article')
        require(RETIRED_TRACKERS.keys().isdisjoint(pages[path].links), f'{path}: retired issue tracker')
    require('account-deletion' in pages['expenses/privacy.html'].ids, 'Expenses: privacy deletion bookmark')
    require({'studio', 'home', *RESOURCES} <= pages['index.html'].ids.keys(), 'Collection: legacy bookmarks')
    for app in RESOURCES:
        check_product(app, pages, PRODUCTION)
    check_invite(pages[INVITE], root)
    if args.reference:
        compare_reference(args.reference.resolve(), root, pages)
    if args.production:
        report_source_revisions()
    mode = 'production rehearsal' if args.production else 'tester preview'
    print(f'PASS: {len(ROUTES)} public pages, 404, download and policy links, metadata and ownership ({mode}).')
    if args.reference:
        print('PASS: release route inventory, hosting files, document wording, links and anchors, and store URLs.')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, ElementTree.ParseError) as error:
        raise SystemExit(f'FAIL: {error}')
