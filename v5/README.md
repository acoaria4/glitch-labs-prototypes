# The Everyday Collection

“Small by choice. Thoughtful by nature.” The studio’s line sits beneath three app emblems on dark satin. Each emblem opens a photographic introduction and a story about the app.

[Velvett](https://velvett.studio/) is the studio’s website for invitations and personal wishes. Its wordmark sits below the three apps on the collection and also links out from the Index and About. Hovering or focusing the collection or Index link turns the signature petal pink. On the collection, plum spreads across the satin. Touchscreens show the colour only during a press. About pairs Velvett’s V with its wordmark and uses the same hover as the other products.

| App | Scroll story | Product page |
| --- | --- | --- |
| Expenses | Print a ₹185 receipt, then split lunch to see what a friend owes | Personal spending, shared balances and optional sync. Available on Google Play and the App Store. |
| AURA | Follow the Moon from new to full and back, or step through 30 lunar days | Vedic birth charts, Porutham compatibility and the Tamil calendar. Available in beta on Google Play and TestFlight. |
| Lumen | Trace light through a prism, predict which colour bends least and turn the page to check | Daily Spark and chapter practice for Grades 9–12. Android beta access is by invitation. The iOS beta is on TestFlight. |

Expenses pairs graphite leather and champagne hardware with warm receipt stock. AURA carries plum velvet and gold into its lunar instrument. Lumen’s berry lacquer and gold frame an ivory optics book. [Studio product stylesheet](../v1/product-themes.css)

## Local preview

Run the following from the repository root and open [The Everyday Collection](http://127.0.0.1:8095/v5/). The local server also serves the custom 404 at missing addresses.

```powershell
python scripts/serve-v5.py
```

Each app has a static entry page. [Expenses](expenses/), [AURA](aura/) and [Lumen](lumen/) open directly on their own hero and store links. Older collection bookmarks ending in `#expenses`, `#aura` or `#lumen` resolve to the corresponding page. The first Tab reaches a skip link. Index opens the chapter list, and Close or Escape returns focus to the app in the collection.

Sound starts with an explicit tap. On phones the sound control lives in the Index. The studio and each app share a three-note motif that opens on D and A. Each has its own final note and timbre. Opening an app directly from its hover preview plays the cue only once. The audio context suspends between cues.

## Materials and behavior

The collection uses the studio’s transparent app artwork and freestanding dot mark. Expenses uses Manrope Semibold with a champagne dot, AURA uses Cormorant Garamond Medium with a copper dot, and Lumen uses Outfit Medium with a gold dot. The studio and the editorial stories use Cormorant Garamond’s drawn italic. DM Sans carries the shared interface text. All four families are self-hosted with their licenses. The satin and the three chapter still lifes were generated for v5.

The smaller Latin versions of Cormorant Garamond and Manrope cover the studio copy. The full files remain available for other characters. To regenerate a Latin file with FontTools, use the original WOFF2 as input and append `-latin` to the output name.

```powershell
python -m fontTools.subset v5/assets/fonts/manrope-semibold.woff2 --unicodes=U+0000-017F,U+2000-22FF --flavor=woff2 --output-file=v5/assets/fonts/manrope-semibold-latin.woff2
```

The fabric shader lights the satin folds on devices with a hover pointer. Touch-only devices use the same photograph and smaller app emblems. Portrait layouts stack the three objects. The collection, product hero, feature overview, store links and support links work with JavaScript disabled.

The three chapters share local copies of GSAP and ScrollTrigger. Touch scrolling is native. On desktop, Lenis runs while a wheel or programmatic scroll is moving. Each chapter holds its opening beneath the masthead when the whole scene fits. Lumen also traces the ray during ordinary page scrolling when its book is taller than the available space. The manual controls work with reduced motion or unavailable motion scripts.

On desktop, the selected emblem and name travel from the collection into the chapter and return on close. Touch, the Index and direct switches between apps use a shorter arrival animation. Returning gives the selected emblem a small settling movement. Keyboard navigation places a visible outline around the app name. Reduced motion presents the final composition immediately. Back and Forward restore a chapter’s reading position and controls. Returning to a saved place below the hero skips the entrance animation. When Lumen’s book is taller than the screen, moving the slider overrides scrolling until the book leaves the viewport. [Oil Motion runtime guidance](https://github.com/oil-oil/oil-motion/blob/main/references/runtime.md)

The Expenses printer adds coffee, a bus fare and lunch. Split lunch divides only the ₹130 lunch. The receipt and the heading below it show ₹185 paid and ₹120 spent. The first feature explains where the other ₹65 went. Undo split restores the original copy. Start over also returns the printer to coffee.

AURA waits for page load before preparing NASA’s packed surface and elevation maps near the viewport. When the browser signals data saving, the texture request waits until the Moon is visible. WebGL and the lightweight Canvas renderer both calculate continuous illumination. An eight-phase image supplies the initial poster, phase controls and fallback if the surface cannot load. [NASA’s CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/)

The lunar story illustrates a complete cycle without a date, location or live lookup. Each of the 30 lunar days, or tithis, covers 12° of the Moon’s progress relative to the Sun. The arrows move one tithi at a time. The eight phase controls and the scrolling dial follow the same cycle. [Lunar cycle checks](../docs/v5-study/QA.md#evergreen-lunar-cycle)

Lumen’s optics plate combines matching unlit and illuminated views of the same piece of glass. The reader controls the beam’s progress independently of the page turn that reveals the answer. Choosing a colour first is optional. Turning the page releases the scroll pin, labels the red and violet rays and updates the review below the book to explain the prediction. “Compare the rays” returns to the revealed diagram. Turning back restores the choice, the original beam position and scroll control of the trace. The optics question is adapted from Lumen item `lumen-g10-science-10-014`.

## App content

Each product hero and its dedicated download page share the same store destinations and availability labels. Expenses is public, AURA is in beta, and Lumen’s Android beta requires an invitation. The product footer links to the install page, support and policies. [Get Expenses](expenses/get/) · [Get AURA](aura/get/) · [Get Lumen](lumen/get/)

On desktops with a fine pointer and at least 960 CSS pixels of width, **Scan with your phone** appears beside the product’s store links. The dialog pairs the app’s installation notes with two labelled QR codes loaded on demand. The page locks at the root so the hero keeps its width and scroll position. Phones keep the direct links.

The `/get/` pages keep both store links and availability notes on one screen at standard text sizes. Short landscape screens place the cover beside the links. Larger text and unusually small windows can scroll. **Help & policies** on narrow screens and **Scan with your phone** on larger screens use native popovers that work without JavaScript.

After changing a store URL, run `node scripts/v5-install-codes.mjs` to regenerate the local codes, then rebuild the pages. The build checks each code’s recorded destination. With the preview running, use `python -X utf8 scripts/check-v5-downloads.py` to verify the store links, modal navigation and no-script fallback. Add `--webkit` to test in Playwright WebKit. [QR generator](../scripts/v5-install-codes.mjs)

The About and Contact pages introduce the studio and connect visitors to the right product team. The three product modules supply headlines, features, store destinations and local resource links. The published support and policy text is kept in the build sources. The Expenses invite accepts `?t=` and `?token=` and opens the app when the visitor selects the link. [About](about.html) · [Contact](contact.html) · [Product content](products/) · [Document sources](../scripts/v5-content/)

Regenerate and check the 22 public pages and the custom 404 from the repository root.

```powershell
node scripts/build-v5-pages.mjs
node scripts/build-v5-pages.mjs --check
python -X utf8 scripts/check-site.py
python -X utf8 scripts/check-v5-release.py
```

Add `--reference v1` to compare routes, document text, links, anchors, store URLs and hosting files with the archived studio. The checker retains the support email edits and pins the four replacement Expenses articles in `EXPENSES_ARTICLES`. If an article changes, review the wording and link destinations in its source and rendered page before replacing just its digest with the value printed by the check. Keep the archived files unchanged. The build and default checks are self-contained. [Page generator](../scripts/build-v5-pages.mjs) · [Release checks](../scripts/check-v5-release.py)

## Rehearse promotion locally

Both builds use `https://theglitchlabs.com/` for canonical and social URLs. The tester pages use `noindex,nofollow`. Run `node scripts/build-v5-pages.mjs --stage-production` to generate a standalone copy in a fresh, ignored `.cache/v5-rehearsal-*` directory. Its root contains the browser modules, assets, policies, invitation handler, original Google ownership file, `CNAME` and `.nojekyll`. The invitation and 404 use `noindex` in production as well.

Pass the printed directory to `python scripts/check-v5-release.py --production --root <directory>` or `python scripts/serve-v5.py --directory <directory> --port 8096` to test the root-mounted build. Publishing that directory to the live domain is a separate release step.

Only the production build includes `robots.txt` and a sitemap of indexable pages. The promotion job reports both the approved source commit and the current prototype `main` revision in its GitHub Actions summary. When they differ, check the candidate locally or update the tester site before using the public preview for sign-off.

## Reference and verification

The site-clone study records Cartier’s measured selector, the interaction through a story, the limits of source instrumentation, and the decisions behind the Glitch Labs adaptation. [Reference teardown](../docs/v5-study/TEARDOWN.md)

Desktop, tablet and phone checks cover the receipt printer, lunar phases, page turn, navigation and motion preferences. [Verification notes and screenshots](../docs/v5-study/QA.md)
