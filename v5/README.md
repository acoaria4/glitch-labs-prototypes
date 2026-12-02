# The Everyday Collection

“Small by choice. Thoughtful by nature.” The studio’s line sits beneath three app emblems on dark satin. Each emblem opens a photographic introduction and a story about the app.

| App | Scroll story | Product page |
| --- | --- | --- |
| Expenses | Feed three purchases onto a single receipt and watch the total reach ₹185 | Personal spending, shared balances and optional sync. Available on Google Play and the App Store. |
| AURA | Scroll through a complete lunar cycle or choose one of eight phases | Vedic birth charts, Porutham compatibility and the Tamil calendar. Available in beta on Google Play and TestFlight. |
| Lumen | Trace a beam through a prism, then turn the page to reveal which colour bends least | Daily Spark and chapter practice for Grades 9–12. Android beta access is by invitation. The iOS beta is on TestFlight. |

Expenses pairs graphite leather and champagne hardware with warm receipt stock. AURA carries plum velvet and gold into its lunar instrument. Lumen’s berry lacquer and gold frame an ivory optics book. [Studio product stylesheet](../v1/product-themes.css)

## Local preview

Run the following from the repository root and open [The Everyday Collection](http://127.0.0.1:8089/v5/).

```powershell
python -m http.server 8089 --bind 127.0.0.1 --protocol HTTP/1.1
```

Each app has a static entry page. [Expenses](expenses/), [AURA](aura/) and [Lumen](lumen/) open directly on their own hero and store links. Older collection bookmarks ending in `#expenses`, `#aura` or `#lumen` resolve to the corresponding page. The first Tab reaches a skip link. Index opens the chapter list, and Close or Escape returns focus to the app in the collection. Sound starts with an explicit tap. The collection has a four-note signature, and each app has a short phrase with its own timbre.

## Materials and behavior

The collection uses the studio’s transparent app artwork and freestanding dot mark. The three wordmarks carry their studio punctuation in champagne for Expenses, copper for AURA and gold for Lumen. The satin and the three chapter still lifes were generated for v5. Cormorant Garamond, DM Sans and Manrope are self-hosted with their licenses.

The fabric shader lights the satin folds on devices with a hover pointer. Touch-only devices use the same photograph and smaller app emblems. Portrait layouts stack the three objects. The collection, product hero, feature overview, store links and support links work with JavaScript disabled.

The three chapters share local copies of GSAP and ScrollTrigger. Touch scrolling is native. On desktop, Lenis runs while a wheel or programmatic scroll is moving. Each chapter holds its opening beneath the masthead when the whole scene fits. Lumen also traces the ray during ordinary page scrolling when its book is taller than the available space. The manual controls work with reduced motion or unavailable motion scripts.

On desktop, the selected emblem travels into the chapter and returns on close. On touch, the chapter opens immediately and its title settles into place. Returning gives the selected emblem a small settling movement. Keyboard navigation places a visible outline around the app name. Reduced motion presents the final composition immediately. Scroll input maps to the current state of each study and can reverse at any point. [Oil Motion runtime guidance](https://github.com/oil-oil/oil-motion/blob/main/references/runtime.md)

AURA loads NASA’s surface and elevation maps as the Moon approaches the viewport. WebGL and the lightweight Canvas renderer both calculate continuous illumination. An eight-phase image supplies the initial poster, phase controls and fallback if the surface cannot load. [NASA’s CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/)

Lumen’s optics plate combines matching unlit and illuminated views of the same piece of glass. The reader controls the beam’s progress independently of the page turn that reveals the answer. The optics question is adapted from Lumen item `lumen-g10-science-10-014`.

## App content

Each hero links directly to the two platforms where the app is available. The labels distinguish public releases, betas and Lumen’s invite-only Android beta. The interactive story leads into a text-only overview of the app’s features. The store links appear again at the foot of the page, alongside support and policies. [Expenses](https://theglitchlabs.com/expenses/) · [AURA](https://theglitchlabs.com/aura/) · [Lumen](https://theglitchlabs.com/lumen/)

The three product modules contain the headlines, features, platform labels, store destinations and links to the maintained studio documents. [Product content](products/)

The collection and product HTML are generated from the shared content and templates. From the repository root, run `node scripts/build-v5-pages.mjs` after editing them. Run `node scripts/build-v5-pages.mjs --check` to check the four committed documents against their sources. [Page generator](../scripts/build-v5-pages.mjs)

Each page provides its own canonical URL and social card. The public base URL points to the tester site, and its pages use `noindex,nofollow`. Update the public base and regenerate the pages when moving to the studio domain. [Page metadata](page-meta.js)

## Reference and verification

The site-clone study records Cartier’s measured selector, the interaction through a story, the limits of source instrumentation, and the decisions behind the Glitch Labs adaptation. [Reference teardown](../docs/v5-study/TEARDOWN.md)

Desktop, tablet and phone checks cover the receipt printer, lunar phases, page turn, navigation and motion preferences. [Verification notes and screenshots](../docs/v5-study/QA.md)
