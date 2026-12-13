"""Exercise the three interactive stories in an already running local v5 preview."""
import argparse
from datetime import date, timedelta

from playwright.sync_api import expect, sync_playwright


def exercise(page, base, mobile):
    def activate(control):
        if mobile:
            control.tap()
        else:
            control.press('Space' if control.get_attribute('type') == 'radio' else 'Enter')

    def open_story(app, action):
        page.goto(f'{base}/{app}/')
        page.locator('.study-material').wait_for()
        if mobile:
            page.wait_for_function("window.ScrollTrigger?.getAll().some(t => t.pin)")
        activate(page.get_by_role('button', name=action))
        # Wait for the native scroll to finish before tapping. Otherwise Playwright
        # may centre the next control itself, advancing the scroll-driven story.
        page.wait_for_function("""() => {
            const top = document.querySelector('.study-material').getBoundingClientRect().top;
            return Math.abs(top - document.querySelector('.masthead').offsetHeight) < 2;
        }""")

    def reopen():
        activate(page.locator('.close-story'))
        page.locator('#collection').wait_for()
        page.go_back()

    open_story('expenses', 'Print a receipt')
    feed = page.locator('.expense-feed')
    for total in ('₹35', '₹55', '₹185'):
        expect(page.locator('.expense-slip-total')).to_have_text(total)
        activate(feed)
    expect(feed).to_contain_text('Undo split')
    reopen()
    expect(page.locator('.expense-slip-total')).to_have_text('₹185')
    expect(page.locator('[data-spent]')).to_have_text('₹120')
    expect(page.locator('[data-owed]')).to_have_text('₹65')
    activate(feed)
    expect(page.locator('[data-spent]')).to_have_text('₹185')
    expect(page.locator('[data-owed]')).to_have_text('₹0')
    activate(page.locator('.expense-restart'))
    expect(page.locator('.expense-slip-total')).to_have_text('₹35')

    open_story('aura', 'Explore the lunar month')
    current = page.locator('.lunar-date time')
    previous = page.get_by_role('button', name='Previous day')
    following = page.get_by_role('button', name='Next day')
    expect(previous).to_be_disabled()
    light = {0: '0', 8: '50', 15: '100', 22: '50', 30: '0'}
    for day in range(31):
        if day:
            activate(following)
        iso = date(2026, 11, 9) + timedelta(days=day)
        expect(current).to_have_attribute('datetime', iso.isoformat())
        if day in (9, 10):
            expect(page.locator('.lunar-tithi strong')).to_have_text('Shukla Navami')
        if day in light:
            expect(page.locator('.lunar-percentage')).to_have_text(light[day])
    expect(following).to_be_disabled()
    activate(previous)
    expect(current).to_have_attribute('datetime', '2026-12-08')
    for day in (18, 19):
        link = page.get_by_role('button', name=f'{day} Nov')
        activate(link)
        expect(current).to_have_attribute('datetime', f'2026-11-{day}')
        expect(link).to_have_attribute('aria-pressed', 'true')
        expect(page.locator('.lunar-tithi strong')).to_have_text('Shukla Navami')

    open_story('lumen', 'Try an optics question')
    turn = page.locator('.lumen-turn')
    answer = page.locator('.lumen-leaf-answer')
    for colour in (None, 'Violet', 'Red', 'Green'):
        if colour:
            activate(page.get_by_role('radio', name=colour))
        activate(turn)
        expect(answer).to_be_visible()
        expect(answer.locator('strong')).to_have_text({
            None: '', 'Violet': 'Violet bends the most.', 'Red': 'You’re right.',
            'Green': 'Green bends more.',
        }[colour])
        expect(page.locator('.lumen-leaf-question')).to_be_hidden()
        expect(page.locator('.lumen-red-ray')).to_have_css('opacity', '1')
        activate(turn)
        expect(answer).to_be_hidden()
        if colour:
            expect(page.get_by_role('radio', name=colour)).to_be_checked()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', nargs='?', default='http://127.0.0.1:8095/v5/')
    parser.add_argument('--webkit', action='store_true')
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.webkit.launch() if args.webkit else playwright.chromium.launch(channel='chrome')
        for mobile, motion in [(True, 'no-preference'), (False, 'reduce')]:
            page = browser.new_page(
                viewport={'width': 390, 'height': 844} if mobile else {'width': 1440, 'height': 900},
                is_mobile=mobile, has_touch=mobile, reduced_motion=motion)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            exercise(page, args.base.rstrip('/'), mobile)
            if errors:
                raise RuntimeError(errors)
            print(f'PASS: Expenses, AURA and Lumen ({browser.browser_type.name}, {motion}).')
            page.close()
        browser.close()


if __name__ == '__main__':
    main()
