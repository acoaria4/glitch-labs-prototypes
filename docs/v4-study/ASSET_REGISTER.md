# V4 asset register

10 November 2026 · Asia/Calcutta. Research and planning only. Afterlight is excluded. No implementation, asset production or publication is authorized by this document. The owner's explicit approval is required before building; publication requires separate approval.

**Current scope clarification:** The active [hero storyboard](HERO_STORYBOARD.md) uses all three existing app artworks equally, with animated colored atmosphere around the selected app. The full-journey model, macro and UI gaps below concern later scenes and do not block this frontal hero treatment. The earlier Lumen-first recommendation does not apply to the current hero-only pass.

## Available identity assets

The four existing V3 illustrations are **1254 × 1254 RGBA with true transparency**. Pixel comparison confirmed their decoded RGBA exactly matches the corresponding finalized lossless masters; different compressed file sizes do not indicate different artwork. [Lossless provenance](G:/Programs/glitch-labs-prototypes/v1/assets/compressed/README.md) records original revision, pixels, profiles and hashes.

| Identity | Existing runtime artwork | Authoritative or higher-quality source |
|---|---|---|
| gLitCh Labs | [studio.webp](G:/Programs/glitch-labs-prototypes/v3/assets/images/studio.webp) | [Finalized platinum master](G:/Programs/glitch-labs-prototypes/v1/assets/compressed/glitchlabs-polished-platinum.webp), 1254 square RGBA |
| Expenses | [expenses.webp](G:/Programs/glitch-labs-prototypes/v3/assets/images/expenses.webp) | [Supplied rounded-plate master](<G:/Programs/expenses-by-glitchlabs/assets/finalized icons/expenses-champagne-on-obsidian-original-master-1254x1254.png>), 1254 square RGBA; [current transparent display](<G:/Programs/expenses-by-glitchlabs/assets/finalized icons/expenses-transparent-display-1024.png>), 1024 square palette PNG with transparency |
| AURA | [aura.webp](G:/Programs/glitch-labs-prototypes/v3/assets/images/aura.webp) | [Ivory master](<G:/Programs/AstroAI/assets/finalized icons/aura-solar-embrace-ivory-master.png>) and [obsidian master](<G:/Programs/AstroAI/assets/finalized icons/aura-solar-embrace-obsidian-master.png>), both 1254 square RGBA |
| Lumen | [lumen.webp](G:/Programs/glitch-labs-prototypes/v3/assets/images/lumen.webp) | [Supplied metallic book](G:/Programs/lumen/assets/launcher/supplied-metallic-book.png), 1254 square RGB with checkerboard exterior; [prepared transparent tile](G:/Programs/lumen/assets/launcher/metallic-book-tile.png), 1254 square RGBA |

Expenses' [source register](<G:/Programs/expenses-by-glitchlabs/assets/finalized icons/README.md>) distinguishes current transparent branding from opaque launcher exports and archived variants. AURA's [source register](<G:/Programs/AstroAI/assets/finalized icons/README.md>) names its light/dark masters as current authority. Its [standalone transparent symbol](G:/Programs/AstroAI/frontend/public/icon-transparent.png) is only 256 square RGBA.

Lumen's [launcher record](G:/Programs/lumen/assets/launcher/README.md) preserves the supplied book and documents exterior cleanup; [active selection](G:/Programs/lumen/assets/launcher/active.json) is `metallic-book`. In-app graphite/lavender/aquamarine/ember [app-icon variants](G:/Programs/lumen/public/brand/ICON-PROVENANCE.md) embed image-generated raster artwork in clipped SVG wrappers. They are not resolution-independent vectors. Earlier sparkle-only SVGs are historical. The launcher and in-app theme contexts should remain distinguishable.

## What the images actually show

Visual inspection found Expenses' champagne bevels and rounded studs over a finely grained dark plate; AURA's brushed warm-metal orb/crescent over ivory; Lumen's gold-edged curled colored pages, rounded sparkles and pink enamel surround. These give V4 an existing material vocabulary. Highlights, shadows and apparent depth are baked into frontal images. A framing change can inspect them; it cannot reveal new sides or relight the metal faithfully. Small bright pixels around AURA/Lumen edges merit background-specific review before compositing; originals remain preserved.

The raster budget is finite: 1254 source pixels displayed at 600 CSS pixels on a 2× screen nearly exhaust the whole-image budget. A crop covering one quarter of the width retains roughly 314 pixels, enough for about 157 CSS pixels at 2×. Screen-filling material macros require new detail assets or faithful geometry. Upscaling cannot establish authentic new detail.

## Functional product evidence

Lumen has six **1080 × 1920 opaque RGB** captures:

1. [Daily Spark](G:/Programs/lumen/store/google-play/en-US/phone-screenshots/01-daily-spark.png).
2. [Subject selection](G:/Programs/lumen/store/google-play/en-US/phone-screenshots/02-subjects.png).
3. [Quiz question](G:/Programs/lumen/store/google-play/en-US/phone-screenshots/03-quiz.png).
4. [Answer explanation](G:/Programs/lumen/store/google-play/en-US/phone-screenshots/04-answer-explanation.png).
5. [Quiz results](G:/Programs/lumen/store/google-play/en-US/phone-screenshots/05-quiz-results.png).
6. [Progress](G:/Programs/lumen/store/google-play/en-US/phone-screenshots/06-progress.png).

The inspected [contact sheet](G:/Programs/lumen/store/google-play/en-US/screenshots-contact-sheet.png) shows a coherent task and outcome. [Capture provenance](G:/Programs/lumen/store/google-play/en-US/UPLOAD-GUIDE.md:31) dates these to 19 September 2026: actual responsive app in Chrome, 360 × 640 logical viewport at 3×, fictional learner Mira, actual bundled quiz interactions. They are not final signed Android captures. Current UI parity is unverified; publishing would require matching the presented product. The 1024 × 500 feature graphic is marketing artwork. No video is included.

No comparable reusable UI screenshot sequence or product video was located for Expenses or AURA in the scanned app/release asset folders. Expenses' [feature graphic](G:/Programs/expenses-by-glitchlabs/assets/marketing/play-feature-graphic-1024x500.png) is 1024 × 500 opaque RGB. Its [legacy horizon plates](G:/Programs/expenses-by-glitchlabs/assets/replay/README.md) are unused. AURA report QA renders exist, but are not approved public demonstration assets. Neither marketing artwork nor a website demo proves a current app workflow.

## Existing 3D interpretations

[V3 provenance](G:/Programs/glitch-labs-prototypes/v3/assets/provenance.json:67) identifies the Expenses/AURA/Lumen standalone SVGs as local reconstructions. The [model factory](G:/Programs/glitch-labs-prototypes/v3/scripts/atelier-models.js:199) adds extrusions, a flattened orb, procedural curved pages/stars and parameterized metal/enamel/glass. These offer geometric starting points; they do not establish approved hidden surfaces or exact correspondence to supplied images. No production GLB/GLTF/Blend masters or complete material-map sets were found in the scanned assets. Generated Portal landscape/basalt images belong to that earlier direction, not V4's approved environment.

## Production gaps and scene consequences

Scene labels follow the [storyboard](G:/Programs/glitch-labs-prototypes/docs/v4-study/STORYBOARD.md). A gap blocks the named effect, not discovery or planning.

| Asset ID and missing production evidence | Affected scenes and consequence | Work after explicit build approval |
|---|---|---|
| **M1** — faithful geometry, approved shallow side conventions and surface finish | S0/S1; E1, A1, L1; C1/C2. Dimensional approaches, highlights and spatial returns cannot be established from front art. | Reconstruct from identity authority; review silhouette, proportions, material samples and newly designed shallow edges. The storyboard does not require back views or moving book leaves. |
| **M2** — high-detail material coverage | E1, A1, L1. Large close-ups would reveal raster limits or generic procedural finishes. | Author matching bevels, grain, brushed direction and roughness detail; inspect at actual display sizes. A source-matched rendered sequence is an alternative to live geometry. |
| **U1** — current Expenses UI journey | E2–E4; supporting view in E5. Functional transitions and readable outcomes lack verified media. | Capture actual personal entry, group split, balances and overview using a coherent fictional dataset; preserve revision and capture provenance. |
| **U2** — current AURA UI journey and language review | A2–A4; supporting view in A5. Charts, dates, calendar and matched English/Tamil states lack verified media. | Capture the intended release with fictional profile data and current feature gates; screen for personal data and review Tamil copy. |
| **U3** — refreshed Lumen states and transition coverage | L2–L5. Six real stills exist, but current UI parity and movement between them are unverified. | Review the current source revision, recapture as needed, record a coherent question/explanation/session/progress route; preserve the ten-question context. |
| Continuous transition coverage | S1 → product entrance; detail → UI; product → C1. Still frames alone cannot prove intermediate choreography or reversal. | Plan camera/object/UI alignment together; create any required intermediate renders or live geometry, then review forward and reverse travel. |
| Confirmed release/action presentation | E5, A5, L5, C2. No asset alone proves availability, prices or a valid destination. | Reconcile product discovery and actual destinations before final action copy and badges. |

**Recommended first complete journey: Lumen.** Its existing UI evidence makes identity → detail → real task → explanation → outcome → action reviewable. That choice does not waive the material/model gaps. After approval, establish this whole local journey before extending the treatment to Expenses and AURA. Retain comparable depth, material inspection, reading holds and continuous handoffs; flat image fades would not satisfy the brief. Publication remains a separate owner decision.
