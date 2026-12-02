# The Everyday Collection

“Small by choice. Thoughtful by nature.” The studio’s line sits beneath three app emblems on dark satin. Each emblem opens a photographic introduction and a story about the app.

| App | Scroll story | Product page |
| --- | --- | --- |
| Expenses | Feed three purchases onto a single receipt and watch the total reach ₹185 | Personal spending, shared balances and optional sync. Available on Google Play and the App Store. |
| AURA | Scroll through a complete lunar cycle or choose one of eight phases | Vedic birth charts, Porutham compatibility and the Tamil calendar. Available in beta on Google Play and TestFlight. |
| Lumen | Trace a beam through a prism, then turn the page to reveal which colour bends least | Daily Spark and chapter practice for Grades 9–12. Android beta access is by invitation. The iOS beta is on TestFlight. |

Expenses pairs graphite leather and champagne hardware with warm receipt stock. AURA carries plum velvet and gold into its lunar instrument. Lumen’s berry lacquer and gold frame an ivory optics book. [Studio product stylesheet](../v1/product-themes.css)

## Local preview

Run the following from the repository root and open [The Everyday Collection](http://127.0.0.1:8095/v5/). The local server also serves the custom 404 at missing addresses.

```powershell
python scripts/serve-v5.py
```

Each app has a static entry page. [Expenses](expenses/), [AURA](aura/) and [Lumen](lumen/) open directly on their own hero and store links. Older collection bookmarks ending in `#expenses`, `#aura` or `#lumen` resolve to the corresponding page. The first Tab reaches a skip link. Index opens the chapter list, and Close or Escape returns focus to the app in the collection. Sound starts with an explicit tap. The collection has a four-note signature, and each app has a short phrase with its own timbre.

## Materials and behavior

The collection uses the studio’s transparent app artwork and freestanding dot mark. Expenses uses Manrope Semibold with a champagne dot, AURA uses Cormorant Garamond Medium with a copper dot, and Lumen uses Outfit Medium with a gold dot. The studio and the editorial stories use Cormorant Garamond’s drawn italic. DM Sans carries the shared interface text. All four families are self-hosted with their licenses. The satin and the three chapter still lifes were generated for v5.

The fabric shader lights the satin folds on devices with a hover pointer. Touch-only devices use the same photograph and smaller app emblems. Portrait layouts stack the three objects. The collection, product hero, feature overview, store links and support links work with JavaScript disabled.

The three chapters share local copies of GSAP and ScrollTrigger. Touch scrolling is native. On desktop, Lenis runs while a wheel or programmatic scroll is moving. Each chapter holds its opening beneath the masthead when the whole scene fits. Lumen also traces the ray during ordinary page scrolling when its book is taller than the available space. The manual controls work with reduced motion or unavailable motion scripts.

On desktop, the selected emblem travels into the chapter and returns on close. On touch, the chapter opens immediately and its title settles into place. Returning gives the selected emblem a small settling movement. Keyboard navigation places a visible outline around the app name. Reduced motion presents the final composition immediately. Scroll input maps to the current state of each study and can reverse at any point. [Oil Motion runtime guidance](https://github.com/oil-oil/oil-motion/blob/main/references/runtime.md)

AURA loads NASA’s surface and elevation maps as the Moon approaches the viewport. WebGL and the lightweight Canvas renderer both calculate continuous illumination. An eight-phase image supplies the initial poster, phase controls and fallback if the surface cannot load. [NASA’s CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/)

Lumen’s optics plate combines matching unlit and illuminated views of the same piece of glass. The reader controls the beam’s progress independently of the page turn that reveals the answer. The optics question is adapted from Lumen item `lumen-g10-science-10-014`.

## App content

Each product hero and its dedicated download page share the same store destinations and availability labels. Expenses is public, AURA is in beta, and Lumen’s Android beta requires an invitation. The product footer links to the install page, support and policies. [Get Expenses](expenses/get/) · [Get AURA](aura/get/) · [Get Lumen](lumen/get/)

On larger screens, each download page offers a QR code for each store. After changing a store URL, run `node scripts/v5-install-codes.mjs` to regenerate the local codes, then rebuild the pages. [QR generator](../scripts/v5-install-codes.mjs)

The About and Contact pages introduce the studio and connect visitors to the right product team. The three product modules supply headlines, features, store destinations and local resource links. The published support and policy text is kept in the build sources. The Expenses invite accepts `?t=` and `?token=` and opens the app when the visitor selects the link. [About](about.html) · [Contact](contact.html) · [Product content](products/) · [Document sources](../scripts/v5-content/)

Regenerate and check the 22 public pages and the custom 404 from the repository root.

```powershell
node scripts/build-v5-pages.mjs
node scripts/build-v5-pages.mjs --check
python -X utf8 scripts/check-site.py
python -X utf8 scripts/check-v5-release.py
```

The release check accepts `--reference "G:/Programs/gLitCh-Labs-Releases"` to compare the public route inventory, document text, links, anchors, store URLs and hosting files to the release checkout. The build and default checks are self-contained. [Page generator](../scripts/build-v5-pages.mjs) · [Release checks](../scripts/check-v5-release.py)

## Rehearse promotion locally

The versioned pages use the tester URLs and `noindex,nofollow`. Run `node scripts/build-v5-pages.mjs --stage-production` to generate a standalone copy in a fresh, ignored `.cache/v5-rehearsal-*` directory. Its root contains the production canonical and social URLs, browser modules, assets, policies, invitation handler, original Google ownership file, `CNAME` and `.nojekyll`. The invitation and 404 retain `noindex`.

Pass the printed directory to `python scripts/check-v5-release.py --production --root <directory>` or `python scripts/serve-v5.py --directory <directory> --port 8096` to test the root-mounted build. Publishing that directory to the live domain is a separate release step.

## Reference and verification

The site-clone study records Cartier’s measured selector, the interaction through a story, the limits of source instrumentation, and the decisions behind the Glitch Labs adaptation. [Reference teardown](../docs/v5-study/TEARDOWN.md)

Desktop, tablet and phone checks cover the receipt printer, lunar phases, page turn, navigation and motion preferences. [Verification notes and screenshots](../docs/v5-study/QA.md)
