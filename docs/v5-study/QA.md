# V5 browser verification

Verified on 1 December 2026 with a loopback HTTP server and Chrome. The captures show how the three opening photographs are framed on desktop and phones. [Desktop journeys](desktop-journeys.webp) · [Phone collection](phone-collection.webp) · [Phone app pages](phone-heroes.webp)

Each chapter opens with direct store or beta links. One interactive scene leads into a text-only product overview and the closing links. [Compare the three scenes](story-interiors.webp)

Chrome’s computed styles matched all nine base chapter color tokens to the corresponding studio product section. The browser theme color follows the photograph on entry, matches the reading masthead on scroll, and returns to the collection color on exit. AURA’s reading masthead uses the same deep plum as the lunar study. [Studio product palettes](../../v1/product-themes.css)

Hero text was checked against the photographed pixels behind its letters on all three pages at nine viewport sizes. Large titles measured at least 3.39:1, platform and beta labels at least 7.42:1, and store names at least 10.82:1. The studio headline measured at least 4.12:1 across six viewport sizes. The centered studio signature uses the freestanding dot mark, with the tiled mark reserved for the browser tab.

## Comparison with the reference

The live Chapter II selector and v5 both display three objects in a row on desktop and a vertical arrangement in portrait. The central wordmark, title beneath the objects, menu entry, sound switch, chapter opening and close-to-collection action are present in both. Measurements below give the top of the collection title in CSS pixels from the top of the viewport. The v5 title uses the studio’s locally hosted Cormorant Garamond. [Source measurements and evidence](TEARDOWN.md)

| Viewport | Cartier title top | V5 title top |
| --- | ---: | ---: |
| 1440 × 900 | 659 | 669 |
| 768 × 1024 | 848 | 806 |
| 390 × 844 | 708 | 694 |

V5 uses original generated still lifes, studio artwork, and a new fabric shader. The title measurements and interaction checks describe the comparison with Cartier. Exact source shader behavior and animation timings remain unverified.

## Verified behavior

- **Collection and navigation.** All three objects open their chapters. Index links switch chapters directly. Close, Escape and the closing link return to the collection. Browser Back and Forward restore the corresponding route. Six rapid hash changes during view transitions settled on the last requested chapter with no runtime errors.
- **Navigation motion.** Chrome showed the selected emblem travelling on entry and returning on close. Interrupting the index transition, changing the motion preference during a route change, and navigating without View Transitions all preserved the destination and its focus. Keyboard activation of Explore the story placed the focused heading beneath the masthead immediately.
- **Wordmarks.** The period is part of each visible app wordmark and is hidden from assistive technology. The three hero dot colors matched the studio values at all nine tested viewport sizes. Their minimum measured contrasts against the photography were 6.38:1 for Expenses, 3.46:1 for AURA and 5.74:1 for Lumen. [Compare the three wordmarks](download-controls.webp)
- **Product typography.** At 320 × 568, 1440 × 900 and 1904 × 936, each overview’s headline, feature rows and closing divider settled on first entry and stayed settled on reverse scroll. At 390 × 844 with reduced motion, Chrome recorded zero editorial transitions.
- **Live motion preferences.** On each chapter, switching the system preference in either direction preserved the selected story step and keyboard focus. The product overview and closing download link held their position as the pin was removed and restored. These checks ran at 320 × 568, 390 × 844 and 1440 × 900.
- **Expenses.** Scrolling fed the same paper strip through coffee, bus fare and lunch. Forward and reverse travel, the keyboard print button and restarting the tape gave the expected ₹35, ₹55 and ₹185 totals.
- **Lumen.** Page scrolling advanced the beam from the incident ray to the interior of the glass and into the spectrum, then retraced its path in reverse. The question stayed open after the spectrum appeared. Activating the page turn revealed the red ray and explanation. Keyboard users could also trace the beam with the slider.
- **Prism sizing.** Chrome wheel input drove the pinned book at 1523 × 749, 1904 × 936, 1920 × 800, 1600 × 800 and 1366 × 660. At 850 × 255 the book followed the page and the ray still traced in both directions.
- **AURA.** Desktop wheel and emulated phone swipes advanced the Moon from new through full and back to new. With WebGL disabled, the software renderer produced 240 distinct poses in a 241-sample cycle and retraced them in reverse. The illustrated phases also worked when the surface texture failed. All eight named phases were available by keyboard.
- **Viewport coverage.** The collection, index and all chapters passed at 320 × 568, 390 × 844, 844 × 390, 768 × 1024, 1024 × 768 and 1440 × 900. No horizontal overflow was observed. The phone checks used browser touch emulation.
- **Phone layout.** In portrait, the collection’s emblem and wordmark share a full-width tap target. Each chapter frames its own photograph above the title and store links. At 320 × 568 and 390 × 844 the product overviews use 16px body text and keep both headline phrases readable. At 568 × 320 and 844 × 390 all three index entries and the sound control fit on screen.
- **Phone stories.** Chrome touch emulation covered all three stories at 320 × 568, 360 × 740, 390 × 844, 667 × 375 and 844 × 390 in both motion settings. The print control sits above the receipt in portrait. AURA’s 46px phase selector fits all eight options on short screens. Lumen’s beam tracks the page while the book scrolls naturally on short portrait screens.
- **App content and access.** All six hero links initiated navigation to their studio-listed store or beta URL. Chrome showed both links before scrolling on every app at 320 × 568, 390 × 844, 844 × 390, 1440 × 900 and 1904 × 936. The story shortcuts focused the closing download region, with the store links and all twelve studio support and policy destinations available there. The text-only overviews fit the tested widths. Keyboard navigation, chapter changes and browser history also passed.
- **Download controls.** Each hero and footer uses the same platform marks and includes beta or invitation status where applicable. All twelve links responded to touch and keyboard focus with a 54px-tall target. On pointer hover, the underline extends and the arrow moves diagonally. With reduced motion, the arrow stays in place and the underline changes immediately. [Compare the three controls](download-controls.webp)
- **Rendering and sound.** The site-clone probe measured one viewport-sized WebGL 1 canvas after its first draw. The fabric stopped rendering after input settled and while offscreen. The static photograph remained visible under reduced motion, context loss and disabled WebGL. Audio started on an explicit gesture and suspended when switched off. The home and index switches stayed synchronized.
- **Fallbacks.** With WebGL and the View Transitions API disabled, chapters still opened and closed. With JavaScript disabled, the three emblems linked to their product pages. Reduced-motion screenshots remained still at rest.
- **Repository checks.** JavaScript syntax checks passed for all twelve v5 modules. The repository validator passed 59 HTML pages and 1,492 local references, including fragment targets and version isolation.

## Touch navigation and motion · 2 December 2026

Playwright’s WebKit reproduced the full-width focus outline after tapping AURA and closing it. After the fix, WebKit and Chrome kept focus on the selected app without painting the touch outline. Tab and Escape restored the visible indicator around the app name. Close, browser Back and Forward, the index, and the three story controls passed at 390 × 844, 320 × 568 with reduced motion, and 844 × 390. These were emulated phone viewports.

Touch routes opened without a full-page snapshot. At 390px and 3× pixel density the three collection emblems transferred 110,048 bytes combined, down from 443,670 bytes. The lunar poster sheet decreased from 317,700 to 77,252 bytes, and the 421,684-byte lighting texture waited until the Moon approached the viewport.

While scrubbing Lumen, a resize notification with identical layout dimensions preserved the pin and current beam position. Instrumentation counted zero idle Lenis callbacks on touch and desktop across half a second. Reversing scroll, rotating the layout, and switching reduced motion preserved the chapter controls.

Chrome recorded all four sound cues from the running page. Their peaks ranged from −13.8 to −12.2 dBFS. The phrases decayed to silence. Sound stayed off until activation, and the two switches stayed synchronized through rapid toggles, chapter changes, and backgrounding. The Windows WebKit test browser did not expose Web Audio.

## Direct product links and story controls · 2 December 2026

The static documents for Expenses, AURA and Lumen each served one product heading, two working store or beta destinations and the feature overview with JavaScript disabled. Each document also supplied its own canonical URL and 1200 × 630 social image. The older collection bookmarks opened the corresponding product and preserved the query string. The crawl used the tester site's repository subdirectory on a local static host.

On the Expenses receipt, Chrome and WebKit matched every readable purchase to the count and total at 804 intermediate positions across desktop and phone viewports. Forward and reverse scrolling, keyboard printing and restarting the receipt all yielded ₹35 for coffee, ₹55 after the bus fare and ₹185 after lunch.

Keyboard checks covered the first-tab skip link, the product links, entry into a chapter, switching chapters in the index, and restoring focus to the originating emblem. Chrome's automated accessibility scan reported zero violations across the four main views at desktop and phone sizes. Testing used browser emulation.

Chrome and WebKit also covered opening each product in portrait, landscape and desktop layouts, with JavaScript enabled and disabled. Each of the 36 cold entries requested one hero photograph. Portrait phones used the smaller image, and rotating the viewport selected the larger photograph. Browser Back and Forward restored a linked download footer after the scroll scene finished sizing in both motion settings.

## Collection captions and reflections · 2 December 2026

Each emblem, wordmark and purpose caption opens a single product link. Chrome and WebKit checked the layout at 320 × 568, 390 × 844, 568 × 320, 768 × 1024 and 1440 × 900. The accessible link names include the captions with JavaScript enabled and disabled. In Chrome, the lowest contrast measured beneath the caption letters across nine viewport sizes was 6.39:1. Before-and-after captures at phone and desktop widths confirmed that the reflected light beneath each emblem fades into the fabric.

Windows Playwright WebKit's desktop renderer crashed during a pointer-initiated native View Transition on both the preceding commit and this revision. Its touch, reduced-motion and fallback navigation passed. Desktop Safari on macOS was outside this run.

After the jury review, the site owner manually opened Expenses successfully in Chrome and on an iPhone. The only observed crash was in the automated Windows desktop WebKit run.

## Velvett and story navigation · 13 December 2026

Velvett has one link below the collection, one in the Index footer and one after the app rows on About. The three numbered app entries remain unchanged. At 320 × 568 the compact Index fits both the Velvett link and Sound. Enlarged text can scroll vertically. Check the following paths when changing the router or scroll effects.

1. Delay GSAP, open each story with the keyboard, then skip to the app links. Release the request. The focused footer should remain in view. Repeat with the request blocked and try the manual controls.
2. At 375 × 667, drag Lumen’s beam to 100% and scroll to the page turn. The full spectrum should stay visible until the book leaves the viewport. Revealing the answer should update the status text once.
3. Open `lumen/?utm_source=studio`, activate Skip to content, reveal the answer and open Expenses via the Index. Back should restore the query, answer, position and focused control. Repeat with reduced motion and with focus on the app links.

The local release rehearsal passed the archive checks and listed 21 indexable URLs in the sitemap. Automated axe scans found no violations across the 22 public pages, the 404 and the open Index at 390 and 1366 pixels. The tests used browser emulation. Screen reader speech on a physical device remains unverified.

### Mobile homepage

Median of three cold runs per version in Lighthouse 13.6 with simulated mobile throttling at 412 × 823. Both builds ran on a local server with gzip and persistent HTTP connections. These measurements compare the two builds under the same conditions. They do not measure live traffic.

| Metric | Previous build | Revised build |
| --- | ---: | ---: |
| Performance | 80 | 94 |
| Transfer | 632 KiB | 434 KiB |
| Largest contentful paint | 5.12 s | 3.04 s |
| Cumulative layout shift | 0.073 | 0.002 |

## Studio refinements · 13 December 2026

Checked the local v5 preview and a root-mounted production rehearsal. The phone tests used browser emulation. Physical devices and screen reader speech remain unverified.

- **Receipt.** In Chrome and WebKit at 390 × 844 and 412 × 915, tap Explore the story and then tap the centre of Print next purchase once. Wait for scroll to settle. The receipt must show two purchases and ₹55, and the status must announce the ₹20 bus fare and ₹55 total. A second tap reaches ₹185. Starting a new tape returns to ₹35. These checks passed with normal and reduced motion. With motion on, reversing the scroll also restored the earlier totals.
- **Lunar cycle.** At 1440 × 900 in Chrome, Tab from Explore the story reached New moon with the top of the pinned section at the 80 px masthead edge. The first Right Arrow advanced scrollY from 820 to 1068. Traversing all eight phases in both directions kept the selected radio and readout together. Under reduced motion the scroll position stayed fixed throughout the arrow sequence.
- **Navigation.** Chrome entry and return checks covered all three apps. The outgoing and incoming headlines appeared separately. Chrome and WebKit restored the selected phase or the reader’s place in Lumen after closing the story and going back. All three install pages filled the viewport at 320 × 568, 390 × 844, 412 × 915, 768 × 1024, 1024 × 1366 and 844 × 390.
- **About.** Median largest contentful paint across three local runs per version improved from 2.53 s to 2.20 s at 390 × 844 with a 4× CPU slowdown, 150 ms latency and 1.6 Mbit/s downloads. Phones use the app icons in the product list. Larger screens retain the photographs.
- **Scroll timing.** On that throttled Chrome profile, scrolling 6 px per animation frame for 2.5 s produced longest frames of 117 ms on Expenses and 125 ms on AURA in the first pass. A second pass in the same browser measured 9 ms and 67 ms respectively. These samples show that first-use stalls can still occur.
- **Access and release.** Automated axe checks reported no WCAG 2.1 A/AA violations on 12 routes at 390 and 1440 px. The preview and production rehearsal passed the release checks against v1. The static audit crawled 24 URLs with zero failures and 27 warnings about punctuation or headings repeated in navigation.

### Navigation and Lumen follow-up

- **Masthead.** Scroll each product until the title reaches the header, then reverse. The header should become opaque before the type passes under it and transparent again on the way back. With the store links partly covered, press Shift+Tab from Explore the story. The focused link cleared the header in all 21 Chrome and WebKit checks across desktop, tablet and phone layouts. With JavaScript off, the header scrolled away with the photograph.
- **Index.** Across 18 Chrome viewport sizes, the lowest sampled contrast against the brightest background pixel behind the control was 7.09:1 at rest and on keyboard focus. On layouts with hover, the minimum was 6.06:1.
- **Skip link.** On the collection, activate Skip to content with Enter and immediately press Tab. In 40 consecutive WebKit checks, focus stayed on Expenses when the browser delivered the delayed hash change.
- **Lumen.** Turn for the answer at 0%, 46% and 100% traced. Each time, the complete spectrum and a label pointing to the red ray appeared. Back to the question restored the original trace. Chrome checks included reduced motion, keyboard and touch input, browser history, a 320 px screen and unavailable motion scripts.

### Studio wordmark and product transitions

- **Wordmark.** At 1440 px the collection mark grew from 139 to 174 px wide and LABS from 8 to 14.2 px. LABS measured 12 px at 320 px on all 23 pages. On hover the dot pattern turns a quarter turn and opens into a rosette. A ripple crosses gLitCh in 290 ms and travels back on exit. The link and LABS stay fixed. The Index mark remains still.
- **Input.** Chrome and WebKit passed 48 checks across eight routes with a mouse, reduced motion and emulated touch. Checks included changing pointer direction mid-animation, reaching the link with Tab and returning to the collection. Reduced motion uses a static colour change.
- **Header fit and contrast.** Chrome and WebKit passed 166 layout checks, including 200% text. Across 18 viewport sizes on the collection and three product covers, the lowest contrast against the brightest pixel behind LABS in Chrome was 6.44:1. The tests used the rendered text bounds and the background with the mark hidden.
- **Entry and return.** In desktop Chrome at 1280 × 720 and 1440 × 900, sample the full 350 ms transition every 5 ms for each app in both directions. At every sample, the emblem or cover was visible and the two headlines stayed separate. The 150 ms entry frame previously showed only satin and the masthead.
- **Interruptions.** During entry from the collection or Index, move the mouse directly to Close, Index or the studio wordmark and click. All 12 Chrome checks reached the intended control. Escape, Back, Forward and navigation without View Transitions also passed.
- **Slow images.** With the cover image held back, all three apps showed the selected emblem and kept the download links available. Releasing the image replaced the emblem with the photograph. Checks covered 320, 390, 768 and 1440 px in Chrome and 320 and 390 px in WebKit. Blocking the image entirely kept the emblem visible, and reopening after restoring the connection loaded the photograph. Touch tests used browser emulation.

### Sprint 3 · Studio identity and collection · 13 December 2026

- **Signature.** The linked mark now uses the original 33 dots in seven rows. Hovering lights the dots from the centre out and accents the dot of the i. In Chrome and WebKit, the mark kept its bounds during the hover and returned to rest after repeated pointer entries. On all 23 generated pages at 320 px, the keyboard reached the studio link, its focus ring fit and LABS measured 12 px. The static Index mark, touch and reduced-motion layouts retain the original single image mask.
- **Collection.** All three captions are visible at rest. At 1440 × 900 the gap between the motto and the footer row increased from 1 to 33 CSS pixels. Chrome layout checks covered 220 viewport sizes at normal and 200% root text size with reduced motion. The checks found no overlap or clipping of the controls, names, captions or motto. Narrow layouts can grow vertically. The minimum sampled contrast for Index across 18 viewport sizes was 7.09 to 1 at rest and on keyboard focus and 6.06 to 1 on hover.
- **Navigation.** On the collection and in the Index, the three internal product links use →. Velvett uses ↗ for its external destination. On the desktop Lumen cover, the two lines of the description keep the grade range with the rest of the sentence.
- **Product transitions.** On desktop Chrome, open and close each app from the collection. The app name and accented full stop travel together within the 350 ms transition. At 150 ms on entry, the incoming artwork has replaced the outgoing icon. On return the captions wait for the name to clear their position. Check both directions at 0, 30, 110, 150, 200, 270 and 350 ms, then check the settled page and keyboard focus.
- **Other entry points.** Opening from the Index, leaving a scrolled story and restoring a saved receipt skipped the shared name animation. The keyboard, touch, reduced-motion and unsupported-browser paths skipped the shared transition. Browser tests used emulated touch.
- **Downloads.** Hover each store link after scrolling stops. Across the three covers and lower download sections, all 12 links stayed under the pointer at both 330 and 750 ms.
- **Follow-up on mobile.** In a separate Chrome run at 390 × 844 with 4× CPU throttling and slow 4G, scroll 6 px per animation frame for 2.5 s, starting 1.9 s after load. The longest frames on the first and second passes were 92 and 9 ms for Expenses, 175 and 9 ms for Lumen, and 75 and 50 ms for AURA. Check the first scroll on a physical phone before drawing conclusions about the cause.

### Sprint 4 · Performance and motion · 13 December 2026

Run `python scripts/profile-v5-motion.py` with the local v5 server running, or pass the URL of a root-mounted rehearsal as its first argument. The optional check uses Python Playwright and installed Chrome. Each run opens a new browser process at 390 × 844, DPR 2, 4× CPU slowdown, 150 ms latency and slow 4G. It scrolls 6 px per animation frame for 2.5 seconds after a 1.9 second pause following load. Compare runs on the same machine.

| Page | Longest frame per run on 3310408 | Longest frame per run on Sprint 4 |
| --- | --- | --- |
| Expenses | 150, 125, 133 ms | 17, 9, 9 ms |
| AURA | 133, 133, 142 ms | 42, 42, 25 ms |
| Lumen | 225, 167, 183 ms | 17, 17, 17 ms |

The nine cold scrolls recorded 17 frames above 50 ms before the changes and none after. The separate concurrent Jury capture recorded individual frames of 93, 120 and 109 ms on the three pages respectively. These are lab samples. Check first scrolls on physical phones before generalising.

- **Receipt.** The barcode and drop shadow were expensive to draw for the first time. Compare all three paper positions and totals after replacing the gradient and filter. The printer stayed aligned at ₹35, ₹55 and ₹185.
- **Moon.** After each tap, check that the lit half matches the percentage, including when no further frame is requested. Windows WebKit showed the previous phase until the next tap. Keeping the latest frame available fixed all four cardinal phases in both normal and reduced motion. Also check loss of WebGL, a missing texture, data saving and history restoration.
- **Book.** Trace the beam forward and back, turn the page, check the spectrum and return to the question. Touch, keyboard, history and reduced motion passed in Chrome. The manual controls worked with the animation libraries blocked.
- **Sound.** No audio context is created until the first opt-in. Test a brief pointer pass, a hover followed by opening the same tile, tab hiding and restoration, and toggling sound in the Index. Muted Chrome and offline audio tests confirmed cue suppression and idle suspension.
- **Navigation.** Both Chrome and Windows Playwright WebKit 26.4 passed nine paths covering interrupted entry, menu switching, history, keyboard, reduced motion and emulated touch. Keeping the vertical scrollbar stable during native transitions fixed the previous Expenses entry crash. Direct app switches and the Index animate the arriving title. Legacy redirects resolve immediately. On WebKit the harness checks `:active-view-transition` because inspecting completed animations with `document.getAnimations()` could close the test tab. Each browser also completed two full rounds of opening and closing every app. Physical Safari was not tested.

### Sprint 5

13 December 2026 · Interactive product stories

With the local v5 server running, use `python -X utf8 scripts/check-v5-stories.py` for Chrome. Add `--webkit` for Playwright WebKit or pass a root-mounted preview URL as the first argument. The checks use Python Playwright, the selected browser and the existing preview. They cover emulated touch with motion at 390 × 844 and keyboard with reduced motion at 1440 × 900.

- **Expenses.** Use Print a receipt. The tape starts at ₹35, reaches ₹55 with the bus fare and ends at ₹185 after lunch. Split lunch divides the ₹130 meal equally. Confirm that the printer still shows ₹185 paid, the tape shows ₹65 owed and ₹120 spent, and the choice survives Close and browser Back. Undo split should restore ₹185 spent. Start over should clear the split. The shared scroll controller now restores a completed pin at its end, preserving subsequent reading offsets only once the reader passes the header.
- **AURA.** Use Explore the lunar month. Step through the 31 dates and check the first and last controls. Both comparison buttons should select Shukla Navami while changing the date and illumination. The [18 November](https://tamil.panchangam.org/dailypanchangam.php?date=2026-11-18) and [19 November](https://tamil.panchangam.org/dailypanchangam.php?date=2026-11-19) Chennai almanac entries corroborate the tithi. Sunrise and sunset use AURA’s own calculations, which differ by a few minutes from that publisher.
- **Lumen.** Use Try an optics question. Turn once without a guess, then try all three colours. Only red should be marked correct. Check the highlighted ray and return to the original trace and prediction. The inactive question face must disappear fully after the turn, including in WebKit.

#### Calendar source

The table in [moon-phases.js](../../v5/moon-phases.js) was generated from AURA’s `app.core.day_calendar.compose_day_calendar` for Chennai (13.0827° N, 80.2707° E, Asia/Kolkata). For each civil date from 9 November through 9 December 2026, use the sunrise tithi, sunrise and sunset. Use the same backend’s `calculate_planets` to subtract the Sun’s longitude from the Moon’s at local midnight, modulo 360°. The initial row starts at conjunction. Daily boundaries are rounded to 0.001°. Keep repeated tithis and skipped numbers as returned.

The four principal phases and next new moon match [Chennai lunation 1285](https://www.timeanddate.com/moon/phases/india/chennai) on 9, 17 and 24 November and 1 and 9 December. A date selection seeks an exact dial stop on dates containing one, or halfway between the two boundary angles otherwise. The disc illustrates illumination through the day. The tithi is a sunrise snapshot, so it need not match the tithi later that day.

#### Verification

The product tests and nine navigation scenarios passed in both Chrome and Windows Playwright WebKit. At 568 × 320 the receipt uses manual controls, the book scrolls in the normal page and the Moon keeps its compact picker. The date shortcuts and product actions were checked both after opening a collection item and on direct product visits. The release rehearsal retained all 110 files. No physical phone or screen reader was tested.

### 13 December 2026 · Downloads and studio copy

Run `python -X utf8 scripts/check-v5-downloads.py` with the local preview running. Add `--webkit` for Playwright WebKit or pass a different preview URL as the first argument. The tests compare links and labels locally without visiting the stores.

- Open each app from the collection with the keyboard. The scan dialog should load only the current app’s two codes, return focus to the trigger on Escape, and close on a backdrop click or browser Back. Narrow the window while scanning to move focus to the first store link.
- Check the hero at the top and again after scrolling down 120 px with a visible desktop scrollbar. The photo should keep the same position and size while the scan dialog opens and closes. Check both codes and their platform labels on a short desktop window.
- Compare the desktop codes with the disclosure on each dedicated download page with scripts off. Keep both stores directly reachable on phones. Check Android invitation status for Lumen and the TestFlight label for both iOS betas.
- Read the product details after using each story. Compare the ₹185 receipt with ₹120 in personal spending, the two Chennai sunrises with the calendar and the optics prediction with the explanation. On About, check the three decisions in the opening spread, the notebook on narrow screens and the four product destinations.

The browser checks passed in Chrome and Windows Playwright WebKit. Closing the dialog during a native page transition originally caused an intermittent WebKit crash on Back. Returns from either dialog now use the simpler arrival animation. All 36 rapid keyboard openings and returns passed across both engines with normal and reduced motion. An independent decoder read the six codes from both locations in both browsers. All 24 rendered samples matched the intended URLs. Physical camera scanning and store eligibility were outside the local tests.

### Sprint 7

Run `python -X utf8 scripts/check-v5-stories.py` and `python -X utf8 scripts/check-v5-downloads.py` against the local preview. Pass the preview URL as the first argument and repeat with `--webkit`. Check both the story and the text that follows it.

- **Expenses.** Split lunch. Check that the next heading reads “₹185 paid. ₹120 spent.” and the first feature explains the remaining ₹65. Close the chapter and go Back. The split should survive. Undo it and check that the original heading returns.
- **AURA.** Both date shortcuts should remain visible together. Select 18 and 19 November and compare 58% and 67% on the dial. Both mornings show Shukla Navami at 06:09 IST. The percentages illustrate the two dial positions. Step to 20 November to clear the selection and restore the introduction without moving the controls.
- **Lumen.** Check that choosing a colour leaves the answer hidden in both the book and the feature text. Turn the page with each colour and once without a guess. “Compare the rays” should return focus to the prism with red and violet labelled. Turning back should restore “Review your answers” and remove the comparison button. Compare the Android invitation and TestFlight wording with the download page.
- **Lumen scrolling.** With the beam at 37%, reveal the answer. The book should stay in place during the turn. Scroll down 120 px and back up. The book should move with the page in both directions while the full spectrum remains visible. Return to the question and check the beam is back at 37% with the original prediction.
- **Narrow screens.** At 960 px, check that “Invite only” fits on one line beside the scan button. At 320 px, the invitation can wrap but both store names should still align. At 768 px, the return arrow should stay beside the collection link on a new row below the product resources.
- **Missing routes.** On a production preview that serves the custom 404, request a nested missing path such as `/aura/old/path/`. Check the 404 response, styling and keyboard access to “Report a broken link” at 320 px. Opening `404.html` directly checks only the document.

On 13 December 2026, Chrome and Windows Playwright WebKit passed the story and download checks. At 320, 390 and 1440 px the restored stories retained the selected results. The AURA comparison fit all 22 browser and viewport combinations. To stress the texture loader, open AURA, select both dates, close, go Back and immediately visit Lumen’s download page. The old bitmap path raised four WebKit errors in 20 runs. All 30 runs with direct image decoding passed. Blocking the texture still leaves the phase poster and controls usable. These tests used browser emulation. Physical Safari, screen readers and store eligibility still need separate checks.

To profile the first Moon render, use a fresh Chrome context at 390 × 844 with device scale factor 2, 4× CPU slowdown, 150 ms latency and 1.6 Mbit/s download. Start scrolling 1.9 seconds after load, advancing 6 CSS pixels per animation frame for 2.5 seconds. Three runs using a bitmap made from a decoded image had worst frames of 58, 50 and 50 ms. Three runs using the frame from `ImageDecoder` directly measured 25, 17 and 17 ms. Ten rapid visits passed with each Chrome decoding path.

### Evergreen lunar cycle

These checks replace the Chennai date comparisons above. The dial represents angular progress through a lunar cycle. A tithi spans 12° of the Moon’s longitude relative to the Sun. The fifteenth ends at full moon and the thirtieth at new moon. See [The Hindu Calendar](https://ignca.gov.in/Asi_data/34958.pdf#page=20). The dial illustrates the sequence without assigning a civil date, location or time to it.

- Open AURA and select “Explore the lunar month”. The opening new moon marks the end of the preceding cycle. No civil dates or local times should appear.
- Use the arrows to step through all 30 tithis. Check Shukla Ashtami at first quarter, Purnima at full moon, Krishna Ashtami at last quarter and Amavasya at the new moon. The first and last positions should disable the corresponding arrow. Check for horizontal overflow at the end.
- Try the eight named phases by keyboard and touch. On short screens use the compact picker. Leave at waning crescent and use browser Back to confirm the selected phase, tithi and illumination return. In reduced motion, the arrows and picker remain usable without scrolling.
- Run `python -X utf8 scripts/check-v5-stories.py` against the local preview, then repeat with `--webkit`. Check that the generated AURA overview describes the same cycle even with scripts disabled.

### Collection and Velvett

- The studio motto sits below the wordmark, followed by the three app links. Velvett has its own centred link and caption below the apps. Check the same layout after closing each product.
- Hover over the Velvett wordmark and caption on the collection. The satin folds should stay in place while their colour changes. Check that the Index signature turns pink.
- On About, compare all four product rows. The artwork should lift, the name should gain an underline and the arrow should move right. Velvett’s V should fit inside the thumbnail and its external arrow should remain diagonal. Its row and lettering should keep their original colours.
- On a phone, check for neutral satin before pressing. Hold the link, then drag to scroll and release. The tint should clear. Follow the link and return with Back to check it clears after navigation too. Look for Sound in the Index on browsers with audio support.
- Tab to Velvett with reduced motion enabled. Expect a visible focus outline everywhere, a colour change on the collection and Index, an underline on About and no arrow movement.

### Studio header · 14 December 2026

- Check for about 22 px above the mark at 1920 × 937 and 15 px at 390 × 844. The Index uses the same vertical alignment and its mark stays still.
- On hover, the full linked mark grows to 106% in 260 ms as the original 33 dots light up. The link bounds and navigation stay fixed. Check that the mark returns in 180 ms, including after a quick pointer pass. Touch and reduced motion skip the enlargement.
- Open AURA at 1280 × 720 and Lumen at 320 × 568. Both stories should pin below the header with the bottom controls visible. The story and download checks passed in Chrome and WebKit.
