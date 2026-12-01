# V4 app collection

The local hero presents the original Expenses, AURA and Lumen artwork on charcoal satin. Each app has a faint pool of color at its base. Hover, keyboard focus and selection spread that light outward through the folds. Moving the pointer across an icon steers the outer color while the contact shadow stays anchored. The pool eases back when the pointer leaves. Clicking or tapping outside the app controls, activating the same app again or pressing Escape restores the resting state.

## Open locally

From the repository root, run the preview server.

```powershell
python -m http.server 8089 --bind 127.0.0.1 --protocol HTTP/1.1
```

Open [V4](http://127.0.0.1:8089/v4/). All runtime assets, fonts and Three.js dependencies are local.

## Presentation

Desktop groups the three app choices in a row up to 930 px wide with art anchors up to 232 px. Portrait places Expenses and AURA above a centered Lumen. Native buttons expose pressed state, names and descriptions. The selected purpose line reserves its space.

The visible icons use the original transparent release artwork documented in the [asset review](ASSET_REVIEW.md). Their visible plate bounds are centered and sized within the buttons so the light pools sit under each app. A shallow displaced cloth mesh supplies the live satin and close contact shadows.

The cloth and low mist carry separate parts of each app's light. AURA pools warm amber near its base with lilac farther out. The active field drifts at a capped rendering rate. The neutral and reduced-motion states render on demand, and rendering pauses while the document is hidden.

The optimized satin image and CSS mist supply the background while WebGL loads or is unavailable. The original icon images, buttons, labels and purpose text are ordinary HTML in every state.

The [preview renderer](../docs/v4-study/production/render_v4_previews.py) can regenerate the earlier v2 model renders in an isolated capture browser.

## Verification

11 November 2026. The original artwork revision passed Chrome checks at 1440, 390 and 320 CSS pixels. The three icon files match their original WebP sources byte for byte. The live page loaded the cloth without requesting model assets. Outside click and tap, app switching, toggling, keyboard activation and Escape passed. The image background preserved selection and dismissal when the live scene was unavailable.

JavaScript syntax checks and the repository link/asset validator pass.

Physical-device frame pacing remains unmeasured. Local hero implementation is approved. Publication requires separate explicit approval.

[Scene storyboard](../docs/v4-study/HERO_STORYBOARD.md) · [Asset provenance and budget](ASSET_REVIEW.md)
