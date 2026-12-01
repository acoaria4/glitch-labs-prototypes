# V4 hero assets for review

10 November 2026, Asia/Calcutta. This is the review of the approved imagegen → 3D asset pass. Expenses, AURA and Lumen receive equal attention; Afterlight and post-selection app imagery remain excluded.

11 November 2026 update. The local hero displays the original release artwork over the live charcoal satin scene. The canvas renders the cloth and app-colored light. The same icons appear over the static cloth and mist fallback. Publication requires separate approval. [Local hero](http://127.0.0.1:8089/v4/)

Built-in imagegen is authorized as required for this work. Every Higgsfield call requires explicit user approval.

[Download the 10 November curated asset review pack](glitch-labs-v4-hero-assets-review.zip). It contains the refreshed raster masters, initial preferred study, actual 3D proof, controlled GLBs, editable sources and prompts. The later material studies are linked below.

## Current app artwork

Each icon is a verified byte-for-byte copy of the original release artwork in `v3/assets/images`. The three WebPs are 1254 × 1254 RGBA. V4 fits the visible artwork to each app button in the layout. File hashes and source paths are recorded in provenance. [Expenses](assets/preview/original/expenses.webp) · [AURA](assets/preview/original/aura.webp) · [Lumen](assets/preview/original/lumen.webp) · [Provenance](assets/provenance.json)

## Material studies on 11 November

The user approved a matched pair of stills to explore a tactile surface and richer selected light.

| Study | Surface and selection |
| --- | --- |
| [Pearl-grey silk](assets/lookdev/hero-03-pearl-silk-aura-selected.png) | Soft silver folds, light neutral base, AURA selected |
| [Illuminated charcoal satin](assets/lookdev/hero-04-charcoal-satin-aura-selected.png) | Graphite valleys, silver-lit ridges, the same AURA selection and composition |

The cloth, contact shadows and color following the folds give both studies stronger depth than the initial runtime. Charcoal separates AURA's ivory plate more clearly and supports the original dark direction. The woven texture is too prominent in both, and the bright contour near AURA's base needs softening. Expenses' nine studs, AURA's orb/crescent and Lumen's three stars/four rays remain recognizable. Exact final mesh and raster correspondence still requires finishing.

The user selected charcoal satin. The local implementation uses quieter texture and an irregular amber pool with lilac spill for AURA. The earlier V2 model study had simpler bevel highlights than the generated stills. [Both prompts and production record](ASSET_PRODUCTION.md) are retained.

Call 13 supplies the [current charcoal satin surface](assets/atmosphere/satin-surface-v3.png) and [1200 × 675 WebP delivery copy](assets/atmosphere/satin-surface-v3.webp). Its irregular curved folds replace call 12's overly parallel, over-smoothed forms; call 11's pebbled grain is also superseded. Downsampling quiets the delivery texture. This image supplies the fallback, live cloth color and broad fold shape. The original app artwork is displayed separately from the cloth and selection light.

## Visual direction

The selected [charcoal satin study](assets/lookdev/hero-04-charcoal-satin-aura-selected.png) establishes the current material direction. The earlier [soft-color hero study](assets/lookdev/hero-02-lumen-selected.png) informed the matte near-black setting and broad violet/rose selection atmosphere. The [warm first study](assets/lookdev/hero-01-expenses-selected.png) retains the earlier fiery exploration. These studies have different framing and must not be used as direct animation endpoints.

The earlier model studies used three refreshed transparent references generated with the built-in imagegen tool. Each is 1254 px RGBA, and the identity and symbol counts were checked. [Expenses reference](assets/icons/expenses-hero-v1.png) · [AURA reference](assets/icons/aura-hero-v1.png) · [Lumen reference](assets/icons/lumen-hero-v1.png)

The static background fallback uses a neutral density texture with feathered edges for its app-colored light. [Mist density v2](assets/atmosphere/mist-density-v2.png)

## Original 3D results

Four Higgsfield model tests were completed. They retained recognizable identities and produced genuine relief and PBR maps, but their wavy edges, faceted details and blotchy finishes did not meet the target. The first Expenses mesh also incorrectly cut holes through its plate; a lighter reconstruction reference fixed that geometry defect in the retry. The raw GLBs and diagnostic reviews are preserved as evidence, not selected production assets.

Clean controlled reconstruction candidates were then authored locally from the existing reconstructed symbol curves and new raster targets, without further generation spend. These are **authored geometry, not untouched Higgsfield output**:

| Candidate | File | Review |
| --- | --- | --- |
| Expenses | [Controlled GLB](assets/models/expenses-controlled-v1.glb) | [Geometry, light and source checks](../docs/v4-study/production/controlled-expenses-v1/REVIEW.md) |
| AURA | [Controlled GLB](assets/models/aura-controlled-v1.glb) | [Geometry, light and source checks](../docs/v4-study/production/review-aura-controlled/REVIEW.md) |
| Lumen | [Controlled GLB](assets/models/lumen-controlled-v1.glb) | [Geometry, light and source checks](../docs/v4-study/production/review-lumen-controlled/REVIEW.md) |

The [combined material proof](assets/lookdev/controlled-collection-material-proof.png) renders the actual controlled GLBs under one light rig. It deliberately isolates the objects; it is not the finished hero, its typography or its cloud animation. Individual reviews include front, shallow-angle, changed-light and neutral-material evidence. Editable Blender sources, construction scripts and prompts are retained alongside the reviews.

These candidates provide cleaner solids, edges and relighting than the automatic meshes. They are not exact replicas of the imagegen targets: Lumen has sharper star tips and different page contours; AURA's crescent and source-curve registration are approximate; constant PBR surfaces do not reproduce the raster's fine brushed-metal detail. The candidates need your visual decision before they are treated as final identities. Physical-device frame pacing and final website compositing remain untested.

## Earlier local V2 study

The approved V2 study refined the geometry and produced transparent renders of the models. Each GLB passed Blender reimport and inspection at hero scale. The models and captures are retained alongside the current release artwork. [Provenance and editable sources](assets/provenance.json)

| App | Refinement and reimport evidence | GLB |
| --- | --- | --- |
| Expenses | Deeper E relief, wider bevels, softer graphite edge and nine separate studs. Eleven closed meshes and 27,064 triangles. Reviewed with a 264 px plate. Faint specular stipple in some Blender highlights was less visible in the browser study. | [Expenses V2](assets/models/expenses-controlled-v2.glb) |
| AURA | A shallow crown and rounded sides give the crescent more depth. Five meshes and 20,754 triangles. Reviewed with a 242 px plate. | [AURA V2](assets/models/aura-controlled-v2.glb) |
| Lumen | Eight individually curled leaves, three rounded stars, four rays and corrected seams. Thirty meshes and 61,012 triangles. Reviewed with a 242 px plate. | [Lumen V2](assets/models/lumen-controlled-v2.glb) |

The V2 finish used soft reflection cards and narrow strip highlights, warmer gold, and stronger clearcoat near the tile edges. Expenses had deeper graphite, and Lumen had richer berry and cobalt.

The V2 study used local Chrome to capture the models and lighting against transparency. The captures matched the desktop reference grain filter while supersampling geometry edges. Each is a verified 640 × 640 RGBA WebP with transparent corners and a 582 × 582 plate footprint at alpha 192. [Expenses study capture](assets/preview/expenses-model-v2.webp) · [AURA study capture](assets/preview/aura-model-v2.webp) · [Lumen study capture](assets/preview/lumen-model-v2.webp) · [Capture script](../docs/v4-study/production/render_v4_previews.py)

## Budget record

- Built-in imagegen: **13 calls recorded**, including 10 through the material studies and calls 11–13 for the charcoal surface refinements. The initial 10-call ceiling is historical. Current approval permits built-in imagegen as required for this work. [All prompts](../docs/v4-study/production/) are saved.
- Higgsfield: **4 model attempts quoted at 18 credits each**, allocating **72 credits** against the earlier 108-credit envelope. No video, rigging or upscale jobs were submitted.
- The earlier Higgsfield envelope had **36 unallocated credits**. Every further Higgsfield call requires explicit user approval.
- Latest account balance response: **335.5 credits**, Pro plan, no active unlimited trial. This is an account snapshot, not a reconciliation of all account activity. The earlier balance difference remains unverified as requested; generation history was not inspected.

See [asset provenance](assets/provenance.json), [image inspection](../docs/v4-study/production/image-inspection.json), [model inspection](../docs/v4-study/production/controlled-model-inspection.json) and the [production ledger](ASSET_PRODUCTION.md) for evidence.

## Review focus

Review the original artwork, cloth and app-colored light together in the local hero. The stills and model proofs document the earlier material studies.
