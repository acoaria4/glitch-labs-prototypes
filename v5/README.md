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

Direct chapter URLs end in `#expenses`, `#aura` and `#lumen`. Index opens the chapter list from anywhere. Close or Escape returns from a story and restores focus to its app. The sound control enables a locally synthesized chord that changes with the selection.

## Materials and behavior

The collection uses the studio’s transparent app artwork and freestanding dot mark. The three wordmarks carry their studio punctuation in champagne for Expenses, copper for AURA and gold for Lumen. The satin and the three chapter still lifes were generated for v5. Cormorant Garamond, DM Sans and Manrope are self-hosted with their licenses.

The fabric shader uses the satin image for both its color and its fold lighting. It renders on input while the light settles. The same photograph supports reduced motion and browsers without WebGL. Portrait layouts stack the three objects. Product links remain usable with JavaScript disabled.

The three chapters share local copies of GSAP, ScrollTrigger and Lenis. Each holds its opening beneath the masthead when the whole scene fits. Lumen also traces the ray during ordinary page scrolling when its book is taller than the available space. Buttons and keyboard controls work with reduced motion or unavailable motion scripts.

Selecting a collection emblem by pointer brings it forward. Closing the chapter returns it to its place. The index sheet opens with a short stagger, and keyboard navigation immediately focuses the destination. Below the stories, each two-part headline and its feature rules settle once as they enter the viewport. Reduced motion presents the final composition directly.

AURA’s Moon uses NASA’s surface and elevation maps. The readout gives the illuminated fraction of the visible disc. Browsers without WebGL use eight pre-rendered phases. [NASA’s CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/)

Lumen’s optics plate combines matching unlit and illuminated views of the same piece of glass. The reader controls the beam’s progress independently of the page turn that reveals the answer. The optics question is adapted from Lumen item `lumen-g10-science-10-014`.

## App content

Each hero links directly to the two platforms where the app is available. The labels distinguish public releases, betas and Lumen’s invite-only Android beta. The interactive story leads into a text-only overview of the app’s features. The store links appear again at the foot of the page, alongside support and policies. [Expenses](https://theglitchlabs.com/expenses/) · [AURA](https://theglitchlabs.com/aura/) · [Lumen](https://theglitchlabs.com/lumen/)

The three product modules contain the headlines, features, platform labels, store destinations and links to the maintained studio documents. [Product content](products/)

## Reference and verification

The site-clone study records Cartier’s measured selector, the interaction through a story, the limits of source instrumentation, and the decisions behind the Glitch Labs adaptation. [Reference teardown](../docs/v5-study/TEARDOWN.md)

Desktop, tablet and phone checks cover the receipt printer, lunar phases, page turn, navigation and motion preferences. [Verification notes and screenshots](../docs/v5-study/QA.md)
