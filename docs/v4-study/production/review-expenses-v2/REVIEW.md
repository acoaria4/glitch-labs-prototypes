# Expenses Tripo v2: geometry and bounded finish trial

10 November 2026 · Asia/Calcutta. Offline asset production/review only. No website implementation, publication or additional paid generation was performed during this review.

**Geometry result: the solid-plate defect is fixed. Material result: a portable finishing candidate exists, but it is not yet accepted at the intended hero quality.**

## Raw retry

- [Technical reference](G:/Programs/glitch-labs-prototypes/v4/assets/icons/expenses-reconstruction-solid-v2.png) uses a light gray backing to distinguish the solid plate. This is reconstruction guidance, not the final dark finish.
- [Source GLB](G:/Programs/glitch-labs-prototypes/v4/assets/models/expenses-tripo-v2-solid.glb) remains unchanged. Correct front is **+X**, up **+Z** in Blender.
- [Front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/01-front.png), [neutral geometry](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/07-front-neutral.png), [25° view](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/02-left25.png), [second light](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/06-front-second-light.png), [report](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/report.json).

Both former E-interior holes are now continuous plate geometry: neutral-render alpha is 255 at (350,310) and (350,450). The E and all nine raised dots are recognizable. This is a viable front/shallow-angle finishing candidate. Bevel paths retain small irregularities, dots remain somewhat faceted, and the generated back repeats the mark. No back-side design approval is implied.

The source has one mesh/material, 26,377 vertices, **44,261 triangles**, and three embedded 4096px PBR maps. Bounds are approximately 0.28675 depth × 0.97653 width × 0.98076 height, so total depth is about 29.4% of width, including both-side relief. Size is 8,665,144 bytes.

## One controlled finishing trial

The reproducible [processing script](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/finish_expenses_trial.py) created a separate [trial GLB](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/finish-trial/expenses-graphite-champagne-trial.glb) and [configuration/provenance](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/finish-trial/finish-config.json).

The original atlas supplied only a warm-metal versus neutral-plate mask. Generated broad color variation, old ORM and old normal maps were discarded. New authored champagne/graphite base color and metallic/roughness maps use tiny UV-space grain, with no baked front picture or incoming highlight bands used as relighting proof. Depth alone was scaled by 0.45; no silhouette/topology reconstruction occurred.

The exported GLB was **reimported into a fresh Blender scene**, then inspected through the same seven views:

- [Final front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/finish-trial/reimport-review/01-front.png).
- [Final left 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/finish-trial/reimport-review/02-left25.png) and [right 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/finish-trial/reimport-review/03-right25.png).
- [Changed-light front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/finish-trial/reimport-review/06-front-second-light.png).
- [Neutral geometry](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/finish-trial/reimport-review/07-front-neutral.png) and [portable-asset report](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v2/finish-trial/reimport-review/report.json).

## Honest outcome

The derivative is self-contained standard glTF: **7,030,320 bytes, one mesh/material, 44,261 triangles, two embedded 2048px maps, no external resources or required extensions**. Depth is now approximately 0.12904, about 13.2% of face width. The plate remains solid and specular response changes with light. This proves portable dimensional response rather than only a convincing still in the authoring scene.

It does **not** yet prove the required finish. At the reviewed size, gold-face shading remains wavy and bevel edges uneven; studs retain visible faceting. The authored UV grain follows the atlas's variable island directions, so it does not establish coherent source-like brushing. Under the bright neutral diagnostic rig, the new plate also reads lighter gray than the desired dark graphite. A final dark stage/light adjustment may change its reading, but that is not evidence that the current asset already matches the target.

The bounded trial stops here. It identifies a workable geometry/portable-material path and the remaining quality gap. Treat the derivative as a review candidate, not a finished hero asset or grounds to claim material parity. Further geometry/normal/material refinement would need a concrete defect-focused plan; dark lighting should not conceal the unresolved shape issues.

Source SHA-256 remains `9b4a8b4adf4390ce557a5b45564f6a2bbe1671815be40aa6afb1366570f0954e`. Trial SHA-256 is `5508c341be8595b509f4fd54c4d0f37aef4640fe7f15f2bde2ac116342eae05d`.
