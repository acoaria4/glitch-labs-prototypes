# Expenses Tripo v1 asset review

10 November 2026 · Asia/Calcutta. Offline asset inspection only; no hero implementation, source-model changes or additional paid generation.

**Assessment: not ready for the intended hero/material standard.** The model contains genuine relief and PBR maps, but it incorrectly cuts through the solid icon plate and substantially loses the source's surface quality. Flattening its depth alone would not fix those defects.

## Evidence

- [Input image](G:/Programs/glitch-labs-prototypes/v4/assets/icons/expenses-hero-v1.png).
- [Unchanged GLB](G:/Programs/glitch-labs-prototypes/v4/assets/models/expenses-tripo-v1.glb).
- Correct front is **+X** in Blender, with **+Z** up. The initial -Y review was edge-on; use the corrected [report](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/report.json).
- [Front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/01-front.png), [left 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/02-left25.png), [right 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/03-right25.png).
- [Second light](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/06-front-second-light.png) and [neutral-material diagnostic](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/07-front-neutral.png).

## Findings

| Check | Observed result |
|---|---|
| Identity | Recognizable E and nine raised dots. The count survives, but studs are visibly faceted and the E bevel has uneven/wavy transitions compared with the source. |
| Solid plate | **Fails.** Two large E-interior regions are holes through the plate. In the front render, pixels (350,310) and (350,450) have alpha 0; adjacent plate pixel (575,350) has alpha 255. The holes persist under neutral material, ruling out a dark texture or lighting explanation. The source shows continuous dark material there. |
| Dimensionality | Actual E/dot relief and edge depth exist in geometry; this is not just a front image on a plane. The mark also appears on the generated back face, an unsupported side convention. |
| Thickness | Bounds are approximately 0.2648 depth × 0.9799 width × 0.9767 height. Total depth is about 27% of face width; this includes relief on both sides, not just the dark plate. It feels too substantial for the restrained shallow icon interpretation. |
| Material | Light changes alter highlights/shadows, so material response is real. However, champagne becomes mottled bronze; dark grain becomes broad irregular patches. The source's clean brushed surface and crisp bevel detail are not retained at the reviewed size. |
| Baked versus responsive detail | The extracted base-color atlas contains tonal bands and shading-like variation, and the normal map contains broad surface variation. Moving the key does not turn this into the supplied sharp brushed-metal/grain detail. Real PBR delivery alone does not establish fidelity. |

## Delivered structure

- One mesh object, one material; 26,356 vertices and **43,006 triangular faces**. No modifiers, nonfinite vertices or zero-area faces were reported.
- Three embedded **4096 × 4096** maps: [base color](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/embedded-textures/base-color.jpg), [packed ORM](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/embedded-textures/orm.jpg), [normal](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-expenses-v1/front-x/embedded-textures/normal.png). These files were extracted byte-for-byte for inspection.
- Blender links base color to color, ORM green to roughness, ORM blue to metallic, and normal through a Normal Map node. The GLB material does not separately reference an occlusion texture. Alpha is 1 without a linked alpha texture.
- File size: 7,418,692 bytes. No external resources or required glTF extensions.
- SHA-256 before and after both review runs: `59fe2e3e38ff8768b69ae0dab140d7d5beef8a11b13f51447f05b8b522fa5011`.

## Consequence

The route is technically feasible: the downloaded GLB imports, renders and reacts to light. This particular model fails a defining identity/material check. A processed derivative could reduce depth, but would additionally require a solid plate repair and surface/material work. Treat that as real corrective asset production, not a passing result hidden by dark lighting. Resolve this example before multiplying paid jobs across the other apps. No further generation was submitted during this review.
