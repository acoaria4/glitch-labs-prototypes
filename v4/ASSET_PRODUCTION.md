# V4 hero asset production

10 November 2026, Asia/Calcutta. Initial authorization covered the imagegen then 3D asset route with 10 built-in imagegen calls and 108 Higgsfield credits. Local hero implementation was approved and completed on 11 November.

The approved charcoal satin material, quieter weave and irregular light pools are implemented in the [local hero](http://127.0.0.1:8089/v4/) on **11 November 2026**. Built-in imagegen is authorized as required for this work, replacing the initial 10-call ceiling. Every Higgsfield call requires explicit user approval. Publication requires separate approval.

## Current assets

- `assets/lookdev/hero-01-expenses-selected.png`: dense warm selection study.
- `assets/lookdev/hero-02-lumen-selected.png`: softer colored atmosphere and wider composition.
- `assets/icons/expenses-hero-v1.png`: regenerated source-preserving Expenses rendering with E and nine dots.
- `assets/icons/aura-hero-v1.png`: regenerated ivory/gold orb-and-crescent rendering.
- `assets/icons/lumen-hero-v1.png`: regenerated book-and-three-stars rendering.
- `assets/atmosphere/mist-density-v2.png`: isolated feathered density-mask candidate; live tint/opacity is still required. The first mask is retained as a superseded study.
- `assets/atmosphere/satin-surface-v3.png`: current charcoal satin surface reference with irregular curved folds and a downsampled WebP delivery copy. Version 1 had conspicuous pebbled grain; version 2 was over-smoothed with overly parallel folds. App objects and selected light are composited independently.
- `assets/icons/expenses-reconstruction-solid-v2.png`: lighter solid-backing reconstruction aid for a controlled model retry, not the chosen hero color.

The three icon renderings are 1254px RGBA PNGs produced with the built-in imagegen tool and actual transparent backgrounds. Their original source artwork remains unchanged. Prompts are retained in `../docs/v4-study/production/`. Material appearance and identity have been visually inspected; generated imagery is not proof of a usable 3D mesh.

## Usage ledger

- Built-in imagegen calls recorded: **13**. The matched material studies brought usage to 10; calls 11–13 developed the charcoal surface through grain, finish and fold-shape refinements. The current authorization permits calls as required for this work.
- Higgsfield model submissions: **4**, quoted at **18 credits each**; **72 credits** allocated against the historical 108-credit envelope.
- Expenses v1 job: `2cbd9a5c-c6cb-4830-a01b-1f06790a6962`, completed but rejected in offline review. The two E interiors incorrectly cut through the solid plate; studs are faceted and the finish is mottled. See `../docs/v4-study/production/review-expenses-v1/REVIEW.md`.
- Expenses solid-reference retry: `5d9883b5-9fc2-446a-abdb-6e253bcebae7`, completed. The plate is solid in neutral rendering, but material/edge quality still falls short. A portable local material/depth trial was exported and reviewed; it remains a trial. Same Tripo H3.1 detailed/PBR configuration and requested 50,000 faces.
- AURA job: `080a6b3e-deb5-474f-98e8-bfdf4f7b4eb2`, completed; real solid relief, coarse finish and crescent edge artifacts.
- Lumen job: `3fe7abd6-f930-4c6b-ac63-961b53051093`, completed; real book/star relief, but blotchy materials and wavy plated edges remain visible at hero scale.
- Video jobs: **0**.

The Expenses reference was uploaded with HTTP 200 and confirmed by Higgsfield. A subsequent download matched the local reference SHA-256 exactly: `434df3990354cd373a488104f7bcd114b0ffc84806e4663313019344db3903d9`. The confirmation tool describes the ready upload state as `uploaded`. Automatic approval review initially rejected generation over that status label; the explicit confirmation text and byte-for-byte validation supported the successful submission. No duplicate model job was submitted.

## Review method

`../docs/v4-study/production/review_glb.py` imports each unchanged downloaded GLB into local Blender, reports geometry/material/texture details, and renders front, shallow angles, side/back, alternate lighting and a neutral-material diagnostic. These offline asset checks are retained for all four completed model jobs.

Visual direction review favors hero study 02's softer atmosphere. Study 01's amber strands are too fiery. These studies have different camera/framing and are not valid direct switch endpoints. Normalize icon presentation by visible bounds rather than equal PNG boxes. Low-alpha fringe remains a black-background compositing review item.

## Controlled candidates and handoff

All three controlled native reconstructions are exported at `assets/models/{expenses,aura,lumen}-controlled-v1.glb`, with editable sources and actual reimport reviews. They use clean curves/solids and separate PBR materials, rather than the generated meshes' irregular geometry/painted finishes. These are authored reconstructions from the prior reconstructed symbol curves and new raster targets; do not label them untouched Higgsfield output. They are review candidates with explicit contour/microtexture differences, especially Lumen. The actual models are shown together in `assets/lookdev/controlled-collection-material-proof.png`.

[Asset review](ASSET_REVIEW.md) is the concise handoff. The earlier Higgsfield envelope had 36 unallocated credits when the model pass ended. Every further Higgsfield call requires explicit user approval. The account snapshot from that pass is 335.5 credits, Pro, no active unlimited trial; account history was not inspected and balance differences are not attributed to this chat.

The controlled model hashes match the inspection record. The 10 November curated review ZIP's per-file manifest hashes and archive integrity passed. The actual GLBs were rendered together after the last mesh cleanup. The later local hero uses these models.

## Material comparison on 11 November

The user approved two still studies after discussing the initial hero's flat background and disconnected light. Built-in imagegen call 9 produced pearl-grey silk with AURA selected. Call 10 edited that scene into illuminated charcoal satin, retaining the camera, object arrangement, fold layout and selection for comparison. The three refreshed app masters were supplied as identity references. Both files are 1672 × 941 RGB PNGs.

- [Pearl silk](assets/lookdev/hero-03-pearl-silk-aura-selected.png) and [prompt](../docs/v4-study/production/09-pearl-silk-study.prompt.txt).
- [Charcoal satin](assets/lookdev/hero-04-charcoal-satin-aura-selected.png) and [prompt](../docs/v4-study/production/10-charcoal-satin-study.prompt.txt).

Both establish a richer material setting, close contact shadows and light spreading through folds. The regular weave and AURA's bright base contour informed refinements in the implemented charcoal scene. The comparison brought historical built-in imagegen usage to 10 calls and used no additional model or video jobs.

Built-in imagegen call 11 created the [first neutral charcoal plate](assets/atmosphere/satin-surface-v1.png), using the approved charcoal study as its reference. Its conspicuous pebbled grain led to the refined version. The [exact prompt](../docs/v4-study/production/11-charcoal-surface-plate.prompt.txt) and source/delivery hashes remain in [provenance](assets/provenance.json).

Call 12 created the [second satin surface](assets/atmosphere/satin-surface-v2.png), quieting the small-scale finish. The 1672 × 941 RGB PNG is 1,626,104 bytes; its [WebP copy](assets/atmosphere/satin-surface-v2.webp) is 19,142 bytes. It reduced the pebbled grain, but its over-smoothed finish and parallel folds led to another refinement. The [refinement prompt](../docs/v4-study/production/12-charcoal-surface-finish.prompt.txt) and both hashes remain in provenance.

Call 13 created the [current natural-fold surface](assets/atmosphere/satin-surface-v3.png), with irregular curved crests and a calm central area. The 1672 × 941 RGB PNG is 2,538,700 bytes. Its [WebP delivery copy](assets/atmosphere/satin-surface-v3.webp) is downsampled to 1200 × 675 RGB, 38,828 bytes, to quiet the small-scale texture. This image supplies the fallback, live cloth color and broad fold shape. The [exact prompt](../docs/v4-study/production/13-charcoal-natural-folds.prompt.txt) and both hashes are recorded in provenance. No additional Higgsfield calls were made.

## Local V2 refinement on 11 November

The user approved local refinement of the app models and matching fallback artwork. Expenses, AURA and Lumen V2 passed Blender reimport and inspection at hero scale. Their new profiles retained the shared champagne finish. The V2 study used these models and their browser-rendered fallback art. This pass used local Blender and Chrome. The generation ledger records 13 built-in imagegen calls and four earlier Higgsfield model jobs. [Asset review](ASSET_REVIEW.md) · [Provenance](assets/provenance.json)

The finish pass adjusts the scene's reflections and materials. Feathered cards and narrow strips shape the highlights, and the tile edges catch more clearcoat. The gold is warmer, Expenses graphite is deeper, and Lumen's berry and cobalt are richer.

The fallback capture script renders this finish in local Chrome with transparent surroundings, the desktop reference grain filter and supersampled geometry edges. Each delivered 640 × 640 RGBA WebP passed the dimension, transparency and file hash checks. The current hero displays the original release images over the live cloth. [Capture script](../docs/v4-study/production/render_v4_previews.py)
