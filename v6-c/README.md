# The studio’s light

The opening shows three app icons pressed into draped black satin, with the studio’s signature above and Velvett below. One lamp, high on the upper left, lights the icons and the folds alike, so every shadow falls away from it. The cloth stays still while the lamp drifts a little and faint cloud passes in front of it. Reaching for an icon lifts it off the cloth. Choosing it carries the icon into its own page, where the app’s object appears. The scene is drawn live in WebGL2 with no libraries.

| App | Object | What it does |
| --- | --- | --- |
| Expenses | A leather ledger, then a brass coin | The app’s icon lands on the ledger’s cover and becomes its raised mark. Scroll to the coin beside it, then cut a ₹180 lunch between two to six people. |
| AURA | The Moon | Opens at tonight’s phase and lights the table by itself. Scroll or drag through the 30 lunar days. |
| Lumen | A cut-glass prism | A thin white beam enters the glass and leaves as a spectrum on a dark stage. Pick which colour bends least and see the angles. |

The studio page crosses the same table and stops at each app with the question behind it. The pointer is a lamp there, and it casts the studio’s 33 dots. Every page shares one header: Menu, the studio’s signature, and Studio.

## Palettes and lettering

| Page | Table | Headings | Text |
| --- | --- | --- | --- |
| Home | Black satin | Cormorant Garamond; each app’s name is in its own lettering, and the signature is DM Sans |
| Studio | Black leather | Cormorant Garamond, italic and capitals | DM Sans |
| Expenses | Espresso, black leather, and gold | Manrope SemiBold | Manrope |
| AURA | Bronze and ivory | Cormorant Garamond | DM Sans |
| Lumen | Near-black plum; the light brings the colour, and buttons are magenta | Outfit | Manrope |

Table and lamp colours are in `scenes.js`. Page colours and fonts are at the top of `style.css`.

## Local preview

From the repository root, run the command below and open [the table](http://127.0.0.1:8097/v6-c/). The page uses JavaScript modules, so opening the file directly will not work.

```powershell
python -m http.server 8097 --bind 127.0.0.1 --protocol HTTP/1.1
```

## Files

| File | Purpose |
| --- | --- |
| `build.mjs` | Holds the copy and writes `index.html`. Run `node v6-c/build.mjs` after changing words. |
| `scenes.js` | Camera, objects, icon tiles, table colour, and lamp for each scene, wide and tall |
| `app.js` | Routes, scrolling, camera flights, and controls |
| `engine.js` | WebGL setup, the studio’s mark, raised lettering, and the path of light through the prism |
| `shaders.js` | The renderer. Each page gets its own smaller version, so the first page opens quickly while the others get ready in the background. |
| `moon.js` | Phase and lunar day from the date |

## Behaviour

- Daylight comes in once as the opening loads. Each icon’s colour shows only inside its own shadow.
- Away from the two moving scenes, rendering stops once the picture settles. Resolution drops on slower graphics hardware.
- With reduced motion, scenes change without a flight and nothing drifts.
- Without JavaScript or WebGL2, the page becomes a plain document with every app, store link, and policy link. The lunar dial and colour question are left out.
- Each page ends with one section that fills a single screen: what else the app does, its store links, and its policies. One scroll past the interactive piece brings the whole section in, and one scroll up takes it back. The object above it is sized to the space the text leaves; on very small screens the section grows and gets a plain ground.
- Velvett’s name on the opening is velvet, in the violet, lilac and petal pink of velvett.studio. Its sheen follows the same lamp, and a lighter stroke crosses the name once when you reach for it.
- Escape closes the menu or returns to the opening. Browser Back and direct links such as `#aura` work.

## Accuracy

The Moon’s phase uses the main terms from Jean Meeus’s *Astronomical Algorithms*. The dial names the lunar day at this moment, while a printed Tamil calendar names the one at local sunrise. The prism follows Snell’s law with glass that spreads colour more than ordinary lab glass, and the page says so.

## Sources

The Moon’s surface and relief come from NASA’s Lunar Reconnaissance Orbiter (LROC and LOLA), baked by `scripts/v6-c-bake-moon.py`. The icon tiles use the supplied icon sheet, with a relief and metal map baked by `scripts/v6-c-bake-icons.py`. The black satin on the home page is the satin from v5, graded and smoothed by `scripts/v6-c-bake-satin.py`; run it again to change the cloth’s colour. Cormorant Garamond, DM Sans, Manrope, and Outfit are self-hosted with their Open Font Licences in `assets/fonts/`. Support, contact, and policy links open the production site.

## Movement

The light on the home page’s satin and the beam in Lumen’s opening keep moving, at up to 60 frames a second. The cloth itself is never bent: that makes it look like water. Everything else is drawn only while something changes. With reduced motion turned on, both hold still.
