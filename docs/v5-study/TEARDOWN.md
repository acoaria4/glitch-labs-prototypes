# Cartier’s collection journey for gLitCh Labs V5

On 1 December 2026 the Chapter II selector was inspected in Chrome at 1440 × 900, 768 × 1024 and 390 × 844. The phone study followed the green stone into Panthère Tunya, scrolled through its opening reveal, then closed it and returned to the collection. The evidence labels follow the supplied site-clone skill. **Confirmed** identifies measurements from the live DOM or computed styles. **Observed** identifies a visible state or response to input. [Cartier experience](https://www.cartier.com/en-fr/lechoeurdespierres) · [Site-clone workflow](https://github.com/cth9191/site-clone/tree/main/skills/clone-site)

## The collection

**Observed.** An oversized title resolves into three stones on a pale, softly folded surface. Their blue, green and magenta reflections anchor each object to that surface. A preview deepens the local colour and displays the name of the piece below. Objects sit side by side on desktop and stack vertically in both portrait viewports. The collection title stays beneath them. [Live experience](https://www.cartier.com/en-fr/lechoeurdespierres)

**Confirmed.** The selector contains one canvas beneath a separate heading, buttons and brand link. The canvas parent is `.GLCanvas`. The heading contains vector artwork. Its computed family is Fancy Cut. Menu and sound labels use 12 px Brilliant Cut. The chapter controls use 20 px on desktop and 24 px in portrait. All values below are rounded CSS pixels. Scrollbar space accounts for the narrower portrait canvas. [Live experience](https://www.cartier.com/en-fr/lechoeurdespierres)

| Measurement | 1440 × 900 | 768 × 1024 | 390 × 844 |
| --- | --- | --- | --- |
| Canvas bounds | 1440 × 900 | 753 × 1025 | 375 × 845 |
| Collection title position, x / y | 434 / 659 | 159 / 848 | 49 / 708 |
| Collection title box | 571 × 161 | 435 × 122 | 276 × 78 |
| Menu position, x / y | 32 / 37 | 16 / 25 | 16 / 25 |
| Chapter button size | 32 × 32 | 40 × 40 | 40 × 40 |

## Inside a story

| Evidence | Reference behavior | Glitch Labs interpretation |
| --- | --- | --- |
| Observed on phone | Choosing the green stone opens a full-height green composition. The same emerald sits inside the finished necklace, above its name and a scroll cue. | Carry the selected app’s emblem and colour from the collection into its opening. |
| Observed on phone | The first scroll preserves the necklace silhouette while the fabric recedes into a light working surface and construction marks appear. | Keep one piece of the interface in place while revealing the work behind it. |
| Observed in the November desktop study | Framing alternates between full-field imagery and readable text with smaller details. The reading layout changes in portrait. | Give each app a quiet interval to explain a specific task in the suite. [Desktop and phone captures](../v4-study/REFERENCE_STUDY.md) |
| Observed on phone | The top-right close control returns to the collection. The chapter picker stays available there. | Give each app an explicit return path and restore the selected item. |

Makemepulse describes the finished jewellery giving way to a painted design drawing. Its case study identifies layered imagery and browser animation as part of the production. The December study establishes the presence of the campaign canvas. [Creator’s case study](https://www.makemepulse.com/case-study/cartier-le-choeur-des-pierres)

The separate headless Chrome session that preloaded the upstream probes received HTTP 403 before the campaign loaded. The measurements above come from the regular Chrome session. The WebGL context version, shader passes, interpolation curves, sound behavior and reduced-motion treatment remain unmeasured. [Probe revision](https://github.com/cth9191/site-clone/tree/f01d396b64afa07870c6fc6757a35b92993791e2/skills/clone-site/scripts)

For V5, the comparison points are the spatial relationship between objects, the deliberate transition into one story, a readable craft reveal, and a way back. The studio’s own materials, colours, product examples and type give those interactions their identity.
