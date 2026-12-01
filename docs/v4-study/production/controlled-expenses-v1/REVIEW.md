# Controlled Expenses asset review

10 November 2026 · Asia/Calcutta. Asset production/review only; no hero implementation or publishing. No additional paid generation was used.

**The native reconstruction resolves the generated models' hollow plate, irregular bevels and wavy surface response. It is ready for the shared collection proof as a clean dimensional candidate. Owner visual approval and the complete hero treatment remain pending.**

## Deliverables

- [Portable GLB](G:/Programs/glitch-labs-prototypes/v4/assets/models/expenses-controlled-v1.glb).
- [Editable Blender source](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/expenses-controlled-v1.blend).
- [Reproducible generation script](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/make_expenses_controlled.py).
- [Provenance and parameters](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/provenance.json).

The final GLB was reimported into a fresh Blender scene and rendered front, ±25°, side, back, with a changed key light and with a neutral-material override. [Machine report](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/reimport-review/report.json).

## Observed geometry and material

- [Front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/reimport-review/01-front.png): complete solid graphite plate, a continuous E, nine separate circular studs. No source-baked image supplies the raised shapes or lighting.
- [Left 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/reimport-review/02-left25.png) and [right 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/reimport-review/03-right25.png): shallow edge depth, smooth rounded studs and regular planar E faces. The prior broad mottling, wood-like UV grain and lumpy bevel response are absent.
- [Changed light](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/reimport-review/06-front-second-light.png): highlights/shadows respond to the new direction. This is standard PBR surface response, not a projected front image.
- [Neutral diagnostic](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/reimport-review/07-front-neutral.png): both E interior regions remain solid plate; nine raised studs survive without material cues.
- [Side](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/reimport-review/04-side.png) and [back](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/controlled-expenses-v1/reimport-review/05-back.png): a 0.10-deep plate with approximately 0.04 front relief. Back is plain graphite rather than a duplicated emblem.

Materials use the shared champagne contract: linear base color (0.72, 0.50, 0.25), metallic 1, roughness 0.25. Graphite uses linear (0.009, 0.010, 0.013), metallic 0, and a packed 512px roughness image varying only around 0.65 ±0.007. The small map supplies subtle finish variation; there is no large grain, normal or color texture carrying old lighting. The strong neutral diagnostic rig makes graphite read gray; the collection proof must establish its final appearance on the intended dark stage.

## Identity correspondence and limits

The [historical SVG](G:/Programs/glitch-labs-prototypes/v3/assets/images/expenses-symbol.svg) is an earlier local reconstruction, not a supplied production vector. Its actual M/L/H/V/C/Z outline was parsed into a filled Bézier solid. E bounds and the nine-circle group were separately registered against the [current image reference](G:/Programs/glitch-labs-prototypes/v4/assets/icons/expenses-hero-v1.png); two lower-arm tip coordinates were adjusted because the historical SVG arm was longer than the image. The dot count, staggered four/five arrangement and reference-sized rounded faces are preserved.

This registration is an authored dimensional interpretation. It does not establish exact pixel-identical geometry, the source's baked lighting, or its fine directional brushed-metal detail at macro scale. The current clean metal is suitable for the planned medium-size hero proof; do not describe it as verified material parity with the image or Cartier. No opening, disassembly or new product function is implied.

## Final technical result

Actual dimensions: **2 × 2 face, 0.14 overall depth**, centered Y/Z at zero. Front +X, up +Z, screen right +Y. The plate accounts for 0.10 of depth. Final file: **1,234,568 bytes; 11 mesh objects; 54,986 triangles; two materials; one embedded 512px texture; no external resources or required extensions**. Reimport reports zero nonfinite vertices and zero zero-area faces. Curve-cap float collapses were pruned reproducibly after export without changing visible surfaces.

Final SHA-256: `10c9de5f271cbcae6495121ab93152030c5c8960f1570e85c72b2650b37b6327`. Original SVG, image references and both downloaded Tripo models remain unchanged. The bounded native trial stops here for collection/owner review.
