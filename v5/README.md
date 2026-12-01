# The Everyday Collection

Three familiar app emblems sit on dark satin. Choose one to enter its story, scroll to uncover its contour drawing, then try an example of the app in use.

| App | Opening object | Interaction |
| --- | --- | --- |
| Expenses | A graphite ledger with a champagne inlay | Divide a fictional ₹960 dinner bill and see what the payer gets back |
| AURA | A gold celestial sphere in an ivory crescent | Locate the Moon, Sun and Venus in AURA’s Chennai sample chart |
| Lumen | A bound book with cobalt and gold pages | Answer a Grade 9 geometry question and reveal the angle bisector |

## Local preview

Run the following from the repository root and open [The Everyday Collection](http://127.0.0.1:8089/v5/).

```powershell
python -m http.server 8089 --bind 127.0.0.1 --protocol HTTP/1.1
```

Direct chapter URLs end in `#expenses`, `#aura` and `#lumen`. Index opens the chapter list from anywhere. Close or Escape returns from a story and restores focus to its app. The sound control enables a locally synthesized chord that changes with the selection.

## Materials and behavior

The collection uses optimized versions of the studio’s existing transparent app artwork. The satin and the three chapter still lifes were generated for v5. Each contour drawing traces the corresponding release artwork. Cormorant Garamond, DM Sans and Manrope are self-hosted with their licenses.

The fabric shader uses the satin image for both its color and its fold lighting. It renders on input while the light settles. The same photograph supports reduced motion and browsers without WebGL. Portrait layouts stack the three objects. Product links remain usable with JavaScript disabled.

On entering a drawing section, scroll exposes the pencil lines. Dragging the divider or using the arrow keys sets the reveal directly. Reduced motion starts the comparison halfway open.

The product examples are editorial demonstrations. The chart placements come from AURA’s bundled Chennai example. The geometry exercise is Lumen item `lumen-g9-math-8-009`.

## Reference and verification

The site-clone study records Cartier’s measured selector, the interaction through a story, the limits of source instrumentation, and the decisions behind the Glitch Labs adaptation. [Reference teardown](../docs/v5-study/TEARDOWN.md)

Desktop, tablet and phone checks cover the three chapters, the artwork reveal, product tasks, navigation and motion preferences. [Verification notes and screenshots](../docs/v5-study/QA.md)
