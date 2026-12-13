"""Measure cold first scrolls in a local v5 preview using Playwright and Chrome."""
import argparse
import json

from playwright.sync_api import sync_playwright


# Keep the stroke and start time comparable to the Sprint 3 measurements.
# A fresh process per page also tests the cost of the first GPU raster.
SCROLL = """async () => {
  const frames = [];
  let previous;
  const start = performance.now();
  await new Promise(done => requestAnimationFrame(function step(now) {
    if (previous !== undefined) frames.push({ms: now - previous, y: scrollY});
    previous = now;
    if (now - start >= 2500) return done();
    scrollBy(0, 6);
    requestAnimationFrame(step);
  }));
  const worst = frames.reduce((a, b) => a.ms > b.ms ? a : b);
  return {
    lcpMs: window.heroPaint, frames: frames.length, distancePx: scrollY,
    worstMs: Math.round(worst.ms), worstAtPx: worst.y,
    over50ms: frames.filter(f => f.ms > 50).length,
  };
}"""


def measure(browser, url):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, reduced_motion='no-preference')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('requestfailed', lambda request: errors.append(f'{request.url} {request.failure}'))
    session = page.context.new_cdp_session(page)
    session.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    session.send('Network.enable')
    session.send('Network.emulateNetworkConditions', {
        'offline': False, 'latency': 150, 'downloadThroughput': 1.6 * 1024**2 / 8,
        'uploadThroughput': 750 * 1024 / 8,
    })
    page.add_init_script("""new PerformanceObserver(list => {
      window.heroPaint = Math.round(list.getEntries().at(-1).startTime);
    }).observe({type: 'largest-contentful-paint', buffered: true})""")
    response = page.goto(url, wait_until='load')
    page.wait_for_timeout(1900)
    if not response.ok or not page.locator('.study-material').is_visible():
        raise RuntimeError(f'No product demonstration at {url}')
    result = page.evaluate(SCROLL)
    if errors or not result['distancePx']:
        raise RuntimeError(f'Invalid scroll sample at {url}: {errors}')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', nargs='?', default='http://127.0.0.1:8095/v5/')
    parser.add_argument('--runs', type=int, default=3)
    args = parser.parse_args()
    if args.runs < 1:
        parser.error('--runs must be positive')
    with sync_playwright() as playwright:
        for run in range(1, args.runs + 1):
            for app in ('expenses', 'aura', 'lumen'):
                url = f"{args.base.rstrip('/')}/{app}/"
                with playwright.chromium.launch(channel='chrome') as browser:
                    sample = measure(browser, url)
                    print(json.dumps(dict(run=run, app=app, **sample)), flush=True)


if __name__ == '__main__':
    main()
