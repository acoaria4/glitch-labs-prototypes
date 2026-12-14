"""Exercise the three interactive stories in an already running local v5 preview."""
import argparse

from playwright.sync_api import expect, sync_playwright


def exercise(page, base, mobile):
    def activate(control):
        if mobile:
            control.tap()
        else:
            control.press('Space' if control.get_attribute('type') == 'radio' else 'Enter')

    def check_lunar_focus(entry):
        # Tab directly from the cover, bypassing the button's scroll action.
        page.evaluate('document.fonts.ready')
        entry.press('Tab')
        expect(page.get_by_role('button', name='Previous lunar day')).to_be_focused()
        page.keyboard.press('Tab')
        page.keyboard.press('Tab')
        expect(page.get_by_role('radio', name='New moon')).to_be_focused()
        assert page.locator('.lunar-atlas').evaluate("""atlas => {
            const {top, bottom} = atlas.getBoundingClientRect();
            return top >= document.querySelector('.masthead').getBoundingClientRect().bottom && bottom <= innerHeight;
        }"""), 'The lunar panel is clipped on keyboard entry'
        position = page.evaluate('scrollY')
        page.keyboard.press('ArrowRight')
        expect(page.get_by_role('radio', name='Waxing crescent')).to_be_focused()
        expect(page.locator('.lunar-choice input:focus + .lunar-key')).to_have_css('outline-width', '2px')
        assert page.evaluate('scrollY') == position, 'Changing phase moved the lunar panel'
        page.keyboard.press('ArrowLeft')

    def open_story(app, action):
        page.goto(f'{base}/{app}/')
        page.locator('.study-material').wait_for()
        entry = page.get_by_role('button', name=action)
        if mobile:
            page.wait_for_function("window.ScrollTrigger?.getAll().some(t => t.pin)")
        elif app == 'aura':
            check_lunar_focus(entry)
        activate(entry)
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

    page.goto(f'{base}/')
    activate(page.locator('.index-toggle'))
    index = page.locator('.index-navigation')
    velvett = index.locator('.index-velvett')
    expect(velvett).to_be_in_viewport()
    expect(velvett).to_have_attribute('href', 'https://velvett.studio/')
    expect(velvett).to_have_attribute('rel', 'external')
    expect(velvett.locator('img')).to_have_js_property('complete', True)
    assert velvett.locator('img').evaluate('img => img.naturalWidth > 0'), 'Missing Velvett mark'
    activate(index.get_by_role('link', name='Back to the collection'))
    expect(page.locator('.index-sheet')).to_be_hidden()

    open_story('expenses', 'Print a receipt')
    feed = page.locator('.expense-feed')
    for total in ('₹35', '₹55', '₹185'):
        expect(page.locator('.expense-slip-total')).to_have_text(total)
        activate(feed)
    expect(feed).to_contain_text('Undo split')
    headline = page.locator('#details-title')
    expect(headline).to_have_text('₹185 paid. ₹120 spent.')
    reopen()
    expect(page.locator('.expense-slip-total')).to_have_text('₹185')
    expect(page.locator('[data-spent]')).to_have_text('₹120')
    expect(page.locator('[data-owed]')).to_have_text('₹65')
    expect(headline).to_have_text('₹185 paid. ₹120 spent.')
    activate(feed)
    expect(headline).to_have_text('What you paid. What you spent.')
    expect(page.locator('[data-spent]')).to_have_text('₹185')
    expect(page.locator('[data-owed]')).to_have_text('₹0')
    activate(page.locator('.expense-restart'))
    expect(page.locator('.expense-slip-total')).to_have_text('₹35')

    open_story('aura', 'Explore the lunar month')
    label = page.locator('.lunar-day')
    tithi = page.locator('.lunar-tithi strong')
    light = page.locator('.lunar-percentage')
    phase = page.locator('.lunar-readout strong')
    previous = page.get_by_role('button', name='Previous lunar day')
    following = page.get_by_role('button', name='Next lunar day')
    expect(page.locator('.lunar-study time, .lunar-study [data-date]')).to_have_count(0)
    expect(page.locator('#details-title')).to_have_text('One cycle. Thirty lunar days.')
    expect(previous).to_be_disabled()
    expect(tithi).to_have_text('Amavasya')
    expect(light).to_have_text('0')
    names = [
        'Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami',
        'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi',
    ]
    for day in range(1, 31):
        activate(following)
        if day in (15, 30):
            expect(tithi).to_have_text('Purnima' if day == 15 else 'Amavasya')
            expect(light).to_have_text('100' if day == 15 else '0')
        else:
            half = 'Shukla' if day < 15 else 'Krishna'
            state = 'Waxing' if day < 15 else 'Waning'
            expect(label).to_have_text(f'Lunar day {day} · {state}')
            expect(tithi).to_have_text(f'{half} {names[(day - 1) % 15]}')
    expect(following).to_be_disabled()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'The Moon marker overflowed at the end of the cycle'
    activate(previous)
    expect(tithi).to_have_text('Krishna Chaturdashi')
    for name, lunar_day, percent in [
        ('New moon', 'Amavasya', '0'), ('Waxing crescent', 'Shukla Chaturthi', '15'),
        ('First quarter', 'Shukla Ashtami', '50'), ('Waxing gibbous', 'Shukla Dwadashi', '85'),
        ('Full moon', 'Purnima', '100'), ('Waning gibbous', 'Krishna Chaturthi', '85'),
        ('Last quarter', 'Krishna Ashtami', '50'), ('Waning crescent', 'Krishna Dwadashi', '15'),
    ]:
        radio = page.get_by_role('radio', name=name, exact=True)
        if mobile:
            page.locator('.lunar-key').get_by_text(name, exact=True).tap()
        else:
            radio.press('Space')
        expect(phase).to_have_text(name)
        expect(tithi).to_have_text(lunar_day)
        expect(light).to_have_text(percent)
        expect(radio).to_be_checked()
    reopen()
    expect(phase).to_have_text('Waning crescent')
    expect(tithi).to_have_text('Krishna Dwadashi')
    expect(light).to_have_text('15')
    expect(page.get_by_role('radio', name='Waning crescent')).to_be_checked()

    open_story('lumen', 'Try an optics question')
    turn = page.locator('.lumen-turn')
    answer = page.locator('.lumen-leaf-answer')
    review = page.locator('.product-features dt').nth(1)
    compare = page.get_by_role('button', name='Compare the rays')
    slider = page.locator('#lumen-light-trace')
    book = page.locator('.lumen-book')
    slider.fill('37')
    for colour in (None, 'Violet', 'Red', 'Green'):
        if colour:
            activate(page.get_by_role('radio', name=colour))
        before = book.bounding_box()['y']
        activate(turn)
        expect(answer).to_be_visible()
        expect(answer.locator('strong')).to_have_text({
            None: '', 'Violet': 'Violet bends the most.', 'Red': 'You’re right.',
            'Green': 'Green bends more.',
        }[colour])
        expect(page.locator('.lumen-leaf-question')).to_be_hidden()
        expect(page.locator('.lumen-red-ray')).to_have_css('opacity', '1')
        expect(page.locator('.lumen-violet-ray')).to_have_css('opacity', '1')
        expect(review).to_have_text(f'You chose {colour.lower()}' if colour else 'Why red bends least')
        if colour is None:
            assert abs(book.bounding_box()['y'] - before) < 2, 'Turning the page moved the book'
            # With the answer open, scrolling both ways should move the book immediately.
            for distance in (120, -120):
                top = book.bounding_box()['y']
                page.evaluate('y => window.scrollBy(0, y)', distance)
                page.wait_for_function(
                    "y => Math.abs(document.querySelector('.lumen-book').getBoundingClientRect().top - y) < 2",
                    arg=top - distance)
        if colour == 'Violet':
            activate(compare)
            expect(page.locator('.lumen-prism')).to_be_focused()
            expect(page.locator('.lumen-prism')).to_be_in_viewport(ratio=0.95)
            expect(answer).to_be_visible()
        activate(turn)
        expect(answer).to_be_hidden()
        expect(slider).to_have_value('37')
        expect(compare).to_have_count(0)
        expect(review).to_have_text('Review your answers')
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
