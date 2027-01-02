# The studio’s light

The opening shows three app icons pressed into draped black satin, with the studio’s signature above and Velvett below. One lamp, high on the upper left, lights the icons and the folds alike, so every shadow falls away from it. The cloth stays still while soft bars of light and shade travel over it, slowly by themselves and further when the pointer leads the lamp, several times as far as the icons shift. Reaching for an icon lifts it off the cloth, and the other two step back and lose their edge. Choosing it carries the icon into its own page, where the app’s object appears. The scene is drawn live in WebGL2 with no libraries.

| App | Object | What it does |
| --- | --- | --- |
| Expenses | A leather ledger, then a brass coin | The app’s icon lands on the ledger’s cover and becomes its raised mark. Scroll to the coin beside it, then cut a ₹180 lunch between two to six people. |
| AURA | The Moon | Opens at tonight’s phase over plum lacquer inlaid with a gold dial, and lights the table by itself. Scroll or drag through the 30 lunar days. |
| Lumen | A cut-glass prism and an open book | The page opens dim; once a visit, a thin white beam crosses the table, enters the glass and falls as a spectrum across the open pages. Pick which colour bends least and see the angles. |

The studio page crosses the same table and stops at each app with the question behind it. The pointer is a lamp there, and it casts the studio’s 33 dots. Every page shares one header: Menu, the studio’s signature, and Studio.

Help, policy, install, contact and wrong-address pages are quiet: the app’s object stands still, and whole, beside or above the words, in the app’s own colours and lettering. Printed, a policy is black on white. An install page fits one screen at every size: upright, the object takes the height the words and links leave; wide, the sizes follow the window’s height. A reader’s larger text still scrolls. Their text comes unchanged from `scripts/v5-content`.

## Palettes and lettering

| Page | Table | Headings | Text |
| --- | --- | --- | --- |
| Home | Black satin | Cormorant Garamond; each app’s name is in its own lettering, and the signature is DM Sans |
| Studio | Black leather | Cormorant Garamond, italic and capitals | DM Sans |
| Expenses | Espresso, black leather, and gold | Manrope SemiBold | Manrope |
| AURA | Plum lacquer, gold and ivory | Cormorant Garamond | DM Sans |
| Lumen | Deep magenta-plum with cream pages; the light brings the rest of the colour, and buttons are magenta | Outfit | Manrope |

Table and lamp colours are in `scenes.js`. Page colours and fonts are at the top of `style.css`; the quiet pages add `pages.css`.

## Local preview

From the repository root, run the command below and open [the table](http://127.0.0.1:8097/v6-c/). The page uses JavaScript modules, so opening the file directly will not work.

```powershell
python -m http.server 8097 --bind 127.0.0.1 --protocol HTTP/1.1
```

## Files

| File | Purpose |
| --- | --- |
| `build.mjs` | Holds the copy of the live pages and writes all 23 pages. Run `node v6-c/build.mjs` after changing words, or with `--check` to see whether the pages are up to date. |
| `shell.mjs` | The head, header and menu that every page shares, and the facts about each app |
| `documents.mjs` | Help, policy, install, contact, and wrong-address pages |
| `menu.js`, `invite.js` | The menu on every page, and the Expenses invitation link |
| `scenes.js` | Camera, objects, icon tiles, table colour, and lamp for each scene, wide and tall |
| `app.js` | Routes, scrolling, camera flights, and controls |
| `engine.js` | WebGL setup, the studio’s mark, and the path of light through the prism |
| `opening.js` | The home page's first moment. The page works without it. |
| `shaders.js` | The renderer. Each page gets its own smaller version, so the first page opens quickly while the others get ready in the background. |
| `moon.js` | Phase and lunar day from the date |
| `site.webmanifest` | The name and icons a phone uses when someone adds the site to its home screen |

## Behaviour

- While the home page gets ready, the studio's logo is the lamp being switched on (`opening.js`). Its dots light from the middle outwards as the page's pieces arrive, and answer a pointer or a finger. Then the logo and the app names go to their places and the light spreads over the satin. It plays once a visit, never holds the page back, and leaves the menu and app links working throughout. With reduced motion it is a still logo.
- Otherwise daylight comes in once as the opening loads. Each icon’s colour shows only inside its own shadow.
- Away from the two moving scenes, rendering stops once the picture settles. Resolution drops on slower graphics hardware.
- With reduced motion, scenes change without a flight and nothing drifts.
- Without JavaScript or WebGL2, the page becomes a plain document with every app, store link, and policy link. The lunar dial and colour question are left out.
- One scroll moves a story by one step, and one scroll back returns it. AURA’s lunar month is the exception: it follows the scroll, from one new moon to the next. The app’s name stays in view at every step. Turning a phone or resizing the window keeps the reader’s place.
- The menu, the words and the closing section share one left edge, `--edge` in `style.css`; the live icons keep to it too. On monitors larger than about 1950 by 1100, words and buttons grow with the table.
- On a short screen the words of a step start higher, and the object draws back until it is clear of them.
- An app’s page and the studio’s page open at once with their words, buttons and a still picture of the scene from `assets/first`. The studio’s dots pulse until the live table fades in over the picture. In Lumen the beam then arrives, and in AURA the Moon runs on from a crescent to tonight.
- Those pictures must match the live framing. After changing how an app’s opening is framed in `scenes.js`, retake them and check the sizes beside `--first` in `style.css`.
- Home prepares the apps behind the first view, the slowest first, and whatever a visitor points at or touches before the rest. An icon chosen before its page is ready waits in the air under the lamp, then flies from there. The larger program for going straight from one app to another is prepared only once someone is inside an app, because leaving or reloading a page has to wait for anything still being prepared. Until then each chapter of the studio's story is drawn by the program of the app it is about.
- Every place has its own address. The page you open brings the others in, so moving between them never reloads the table. Old addresses such as `#aura` still work.
- Each page ends with one section that fills a single screen: what else the app does, its store links, and its policies. One scroll past the interactive piece brings the whole section in, and one scroll up takes it back. The object above it is sized to the space the text leaves; on very small screens the section grows and gets a plain ground.
- Velvett’s name on the opening is velvet, in the violet, lilac and petal pink of velvett.studio. Its sheen follows the same lamp, and a lighter stroke crosses the name once when you reach for it.
- Escape closes the menu or returns to the opening. Browser Back works.

## Accuracy

The Moon’s phase uses the main terms from Jean Meeus’s *Astronomical Algorithms*. The dial names the lunar day at this moment, while a printed Tamil calendar names the one at local sunrise. The prism follows Snell’s law with glass that spreads colour more than ordinary lab glass, and the page says so.

## Sources

The Moon’s surface and relief come from NASA’s Lunar Reconnaissance Orbiter (LROC and LOLA), baked by `scripts/v6-c-bake-moon.py`. The icon tiles use the supplied icon sheet, with a relief and metal map baked by `scripts/v6-c-bake-icons.py`. The black satin on the home page is two images made with Higgsfield, one wide and one tall for phones, graded by `scripts/v6-c-bake-satin.py`. The still and share images are photographs of the live table. The phone icons are cut from the supplied studio icon in `v1/assets/glitchlabs.png`. Cormorant Garamond, DM Sans, Manrope, and Outfit are self-hosted with their Open Font Licences in `assets/fonts/`. The upright Cormorant is cut from `v5/assets/fonts/cormorant-garamond-medium.woff2` and keeps its full-height figures, for numbered headings.

## Live build

`node v6-c/build.mjs --stage-production` writes the live site to a new folder in `.cache`. There, every script, style sheet and picture has a mark made from its contents in its name, so nobody gets a new page with an old script after a release. A page kept from before a release fetches itself afresh, once. The share pictures, the favicon and the phone icons keep their names, because other sites and phones know them by name. Previews keep plain names throughout.

## Release checks

```powershell
python scripts/check-site.py
python scripts/check-v6-release.py --reference v1
node v6-c/build.mjs --stage-production
```

The last command writes the live site, with its sitemap and search settings, to a new `.cache/v6-rehearsal-…` folder. Check that folder with `python scripts/check-v6-release.py --production --root <folder> --reference v1`.

## Movement

The light on the home page’s satin and the beam in Lumen’s opening keep moving, at up to 60 frames a second. The cloth itself is never bent: that makes it look like water. Everything else is drawn only while something changes. With reduced motion turned on, both hold still.
