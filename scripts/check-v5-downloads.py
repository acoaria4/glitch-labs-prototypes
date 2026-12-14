"""Test the local product-to-phone flow without opening any external store."""
import argparse
from urllib.parse import urljoin

from playwright.sync_api import expect, sync_playwright


APPS = ('expenses', 'aura', 'lumen')


def cover_geometry(page):
    # Let the scroll-driven photo transform settle before sampling its position.
    return page.evaluate("""async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const photo = document.querySelector('.cover-photo').getBoundingClientRect();
        return [scrollY, photo.x, photo.y, photo.width, photo.height].map(v => Math.round(v * 10));
    }""")


def stores(page):
    links = page.locator('#download a')
    expect(links).to_have_count(2)
    for link in links.all():
        expect(link).to_be_visible()
    return [(link.get_attribute('href'), ' '.join(link.text_content().split())) for link in links.all()]


def check_install_layout(page, width, height, large_text=False):
    page.set_viewport_size({'width': width, 'height': height})
    if large_text:
        page.evaluate("document.documentElement.style.fontSize = '200%'")
    page.evaluate('document.fonts.ready')
    layout = f'{page.url} at {width}x{height}' + (' with 200% text' if large_text else '')
    root = page.locator('html')
    assert root.evaluate('el => el.scrollWidth <= el.clientWidth'), f'Horizontal overflow on {layout}'
    if not large_text:
        assert root.evaluate('el => el.scrollHeight <= el.clientHeight'), f'Vertical overflow on {layout}'

    footer = page.locator('footer')
    expect(footer, layout).to_be_visible()
    for link in page.locator('#download a').all():
        # Hit-test each destination without leaving the page.
        assert link.evaluate("""(a, largeText) => {
            if (largeText) a.scrollIntoView({block: 'center'});
            const {x, y, width, height} = a.getBoundingClientRect();
            return width >= 44 && height >= 44 &&
                a.scrollWidth <= a.clientWidth && a.scrollHeight <= a.clientHeight &&
                a.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        }""", large_text), f'Small, clipped or obscured store link on {layout}'
        expect(link, layout).to_be_in_viewport(ratio=0.99)
    if large_text:
        footer.evaluate("el => el.scrollIntoView({block: 'end'})")
    expect(footer, layout).to_be_in_viewport(ratio=0.99)


def check_popover(page, trigger, content):
    button = page.locator(trigger)
    panel = page.locator(content)
    expect(button).to_be_in_viewport(ratio=0.99)
    stores_before = page.locator('#download').bounding_box()
    button.press('Enter')
    expect(panel).to_be_visible()
    expect(panel).to_be_in_viewport(ratio=0.99)
    assert page.locator('#download').bounding_box() == stores_before
    for link in panel.locator('a').all():
        expect(link).to_be_in_viewport(ratio=0.99)
    page.keyboard.press('Escape')
    expect(panel).not_to_be_visible()
    expect(button).to_be_focused()
    assert page.locator('#download').bounding_box() == stores_before


def check_downloads(browser, root):
    errors = []
    desktop = browser.new_page(viewport={'width': 1440, 'height': 900})
    phone = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    static = browser.new_page(java_script_enabled=False)
    for page in (desktop, phone, static):
        page.on('pageerror', lambda e: errors.append(str(e)))

    requested = []
    desktop.on('request', lambda r: requested.append(r.url) if '/install-codes/' in r.url else None)
    desktop.goto(root)
    desktop.wait_for_selector('html.interactive')
    toggle = desktop.get_by_role('button', name='Scan with your phone')
    dialog = desktop.locator('#scan-sheet')
    for app in APPS:
        url = urljoin(root, app + '/')
        requested.clear()
        desktop.locator('#' + app).press('Enter')
        expect(toggle).to_be_visible()
        expected = stores(desktop)
        assert not requested, f'{app} fetched QR codes before opening the dialog'
        toggle.press('Enter')
        expect(dialog.locator('.scan-close')).to_be_focused()
        links = dialog.locator('a')
        expect(links).to_have_count(2)
        for link, (href, _) in zip(links.all(), expected):
            desktop.keyboard.press('Tab')
            expect(link).to_be_focused()
            expect(link).to_have_attribute('href', href)
        desktop.wait_for_function("Array.from(document.querySelectorAll('.scan-codes img')).every(i => i.naturalWidth)")
        images = dialog.locator('img').evaluate_all('images => images.map(i => i.src)')
        assert len(set(images)) == 2 and set(images) == set(requested)
        desktop.keyboard.press('Escape')
        expect(dialog).not_to_be_visible()
        expect(toggle).to_be_focused()
        expect(desktop).to_have_url(url)
        # A change of scroll container can reset the parallax partway down the hero.
        desktop.evaluate('window.scrollTo(0, 120)')
        desktop.wait_for_function('scrollY === 120')
        cover = cover_geometry(desktop)
        toggle.click()
        expect(dialog).to_be_visible()
        assert cover_geometry(desktop) == cover, f'{app} hero moved when opening the scanner'
        desktop.mouse.click(8, 8)
        expect(dialog).not_to_be_visible()
        assert cover_geometry(desktop) == cover, f'{app} hero moved when closing the scanner'
        toggle.click()
        desktop.go_back()
        expect(dialog).not_to_be_visible()
        expect(desktop.locator('#collection')).to_be_visible()
        expect(desktop.locator('#' + app)).to_be_focused()

        phone.goto(url)
        phone.wait_for_selector('html.interactive')
        expect(phone.locator('.scan-toggle')).not_to_be_visible()
        assert stores(phone) == expected
        static.goto(url + 'get/')
        assert stores(static) == expected
        check_install_layout(static, 1366, 768)
        resources = static.locator('#install-resources a').all()
        assert resources, f'Missing footer resources for {app}'
        for link in resources:
            expect(link).to_be_visible()
            expect(link).to_be_in_viewport(ratio=0.99)
        check_popover(static, 'button.install-handoff', '#install-qr')
        assert [link.get_attribute('href') for link in static.locator('.handoff-codes a').all()] == [
            href for href, _ in expected
        ]
        assert static.locator('.handoff-codes img').evaluate_all('images => images.map(i => i.src)') == images
        for width, height in [(667, 375), (568, 320), (390, 844), (320, 568), (320, 480)]:
            check_install_layout(static, width, height)
        check_popover(static, 'button.install-help', '#install-resources')
        check_install_layout(static, 320, 568, large_text=True)

    desktop.goto(url)
    toggle.click()
    desktop.set_viewport_size({'width': 760, 'height': 820})
    expect(dialog).not_to_be_visible()
    expect(desktop.locator('#download a').first).to_be_focused()
    assert not errors, errors
    print(f'PASS: {browser.browser_type.name} desktop, touch and no-script downloads for all three products.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', nargs='?', default='http://127.0.0.1:8095/v5/')
    parser.add_argument('--webkit', action='store_true')
    args = parser.parse_args()
    with sync_playwright() as playwright:
        # Headless Chrome hides the scrollbar by default, masking layout shifts.
        browser = playwright.webkit.launch() if args.webkit else playwright.chromium.launch(
            channel='chrome', ignore_default_args=['--hide-scrollbars'], args=['--disable-features=OverlayScrollbar']
        )
        check_downloads(browser, args.base.rstrip('/') + '/')
        browser.close()
