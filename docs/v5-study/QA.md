# V5 browser verification

Verified on 1 December 2026 with a loopback HTTP server and Chrome. These captures show the collection and the three chapter openings on desktop, plus the portrait arrangement. [Desktop journeys](desktop-journeys.webp) · [Phone collection](phone-collection.webp)

## Comparison with the reference

The live Chapter II selector and v5 both display three objects in a row on desktop and a vertical arrangement in portrait. The central wordmark, title beneath the objects, menu entry, sound switch, chapter opening and close-to-collection action are present in both. Measurements below give the top of the collection title in CSS pixels from the top of the viewport. The v5 title uses the studio’s locally hosted Cormorant Garamond. [Source measurements and evidence](TEARDOWN.md)

| Viewport | Cartier title top | V5 title top |
| --- | ---: | ---: |
| 1440 × 900 | 659 | 667 |
| 768 × 1024 | 848 | 777 |
| 390 × 844 | 708 | 662 |

V5 uses original generated still lifes, studio artwork, and a new fabric shader. The title measurements and interaction checks describe the comparison with Cartier. Exact source shader behavior and animation timings remain unverified.

## Verified behavior

- **Collection and navigation.** All three objects open their chapters. Index links switch chapters directly. Close, Escape and the closing link return to the collection. Browser Back and Forward restore the corresponding route. Six rapid hash changes during view transitions settled on the last requested chapter with no runtime errors.
- **Drawing and product tasks.** Scrolling forward and backward moved the drawing comparison between 94% and 50% finished. Manual range input retained the chosen position. Keyboard and touch reached the drawing and all task controls. Both ends of each slider were captured and compared. The dinner split, three planetary positions and geometry explanation produced the expected results.
- **Viewport coverage.** The collection, index and all chapters passed at 320 × 568, 390 × 844, 844 × 390, 768 × 1024, 1024 × 768 and 1440 × 900. No horizontal overflow was observed. The phone checks used browser touch emulation.
- **Rendering and sound.** The site-clone probe measured one viewport-sized WebGL 1 canvas after its first draw. The fabric stopped rendering after input settled and while offscreen. The static photograph remained visible under reduced motion, context loss and disabled WebGL. Audio started on an explicit gesture and suspended when switched off. The home and index switches stayed synchronized.
- **Fallbacks.** With WebGL and the View Transitions API disabled, chapters still opened and closed. With JavaScript disabled, the three emblems linked to their product pages. Reduced-motion screenshots remained still at rest.
- **Repository checks.** JavaScript syntax checks passed for all four v5 modules. The repository validator passed 59 HTML pages and 1,485 local references, including fragment targets and version isolation.
