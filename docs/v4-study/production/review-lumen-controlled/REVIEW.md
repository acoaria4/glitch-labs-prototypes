# Lumen controlled native geometry review

10 November 2026, Asia/Calcutta. One bounded local asset trial with necessary surface/lighting corrections. No AI service, paid generation, source-art edit or website implementation was performed.

## Verdict

**Controlled candidate for the combined collection proof, not final identity approval.** This version is markedly cleaner than the raw Tripo result: smooth constant PBR materials replace mottled textures, page relief is native geometry, and the highlights change with the key light. At a 322px icon width, the book, three stars, four rays and binding remain clear. It provides a reviewable material alternative without additional AI spend.

It is still a reconstruction. The stars have sharper tips than the inflated rounded stars in the [refreshed reference](../../../../v4/assets/icons/lumen-hero-v1.png). The SVG-derived book has straighter outer edges, a more explicit vertical gold spine, and less fluidly curled/splayed leaves. Its colored bands do not reproduce the raster's exact visible page divisions. No brushed microdetail is simulated or claimed; surfaces are deliberately clean. The review rig also makes the berry and colored metals lighter than the reference, especially at the shallow left view. These differences require an owner decision or further authorized asset finishing before calling it final.

## Deliverables and provenance

- [Portable PBR GLB](../../../../v4/assets/models/lumen-controlled-v1.glb).
- [Editable Blender source](../../../../v4/assets/models/lumen-controlled-v1.blend).
- [Reproducible construction script](../../../../v4/assets/models/lumen-controlled-v1.py).
- [Source record](../../../../v4/assets/models/lumen-controlled-v1-source.json).

The book outlines start with [V3 lumen-symbol.svg](../../../../v3/assets/images/lumen-symbol.svg), which is a prior prototype reconstruction, not an original supplied vector master. The curved-sheet and puffy-star vocabulary in the existing V3 model code was consulted. Star scale/placement was adjusted toward the refreshed raster. Existing SVG, raster and Tripo files remain unchanged.

## Rendered checks

The final GLB was re-imported in Blender 5.2.3 LTS using the existing offline review script. +X is front, +Z up and +Y screen right. A 768px set and a 512px set share the same standard area-light rig. The smaller front's visible silhouette is **322 × 322 pixels**, measured above alpha 127; it was inspected directly at that size.

| Check | Evidence and result |
| --- | --- |
| Identity/counts | [Front](01-front.png): exactly three four-point stars, four diagonal capsule rays, open layered book and blue oval binding. Reference colors remain distinct. See the proportion differences in the verdict. |
| Actual form | [Neutral override](07-front-neutral.png) and [shallow view](02-left25.png): separate closed leaves with real shallow arch/outer curl, edge thickness, gold borders and raised stars. No image plane supplies the front identity. |
| Smooth material | [Front](01-front.png): clean enamel and colored metal, without wood grain, mottled texture or Tripo's irregular plated outlines. Constant-material simplicity is intentional. |
| Relighting | [Changed key light](06-front-second-light.png): highlights and cast shading move across the metal, curved relief and enamel. This is genuine geometry/PBR response rather than painted highlight movement. |
| Shallow angles | [Left](02-left25.png), [right](03-right25.png): solid tile thickness and layer separation remain visible. Outline shape remains more geometric than the raster source. |
| Hero size | [322px front](hero-size/01-front.png), [shallow](hero-size/02-left25.png), [changed light](hero-size/06-front-second-light.png): legible and clean. Shallow lighting can desaturate/lighten the palette; combined-scene lighting needs review. |
| Side/back | [Side](04-side.png), [back](05-back.png): a shallow solid tile with a plain enamel back and thin gold edge. These are designed hidden surfaces, not supplied brand views. No obvious through-hole appeared in these diagnostic views. Topological watertightness was not separately certified. |

## Technical results

| Metric | Final GLB result |
| --- | --- |
| File size | 2,255,552 bytes |
| Geometry | 34 mesh objects; 143,084 triangles |
| Materials/images | 8 portable PBR materials; 0 image textures or external resources |
| Body contract | 2 × 2 tile, base depth 0.10; centered at Y/Z zero |
| Full bounds including relief/rim | X depth 0.285; Y/Z approximately 2.0051 each; bottom Z approximately -1.0026 |
| Material response | Gold metalness 1 / roughness .25; enamel roughness .30; colored leaves approximately .26–.32 roughness |
| Geometry sanity | 0 nonfinite vertices; 0 zero-area faces reported |
| Hash before/after final re-import | `270564357a2e561ac31d4e19fa0cef60d9813f86a61d088de051447ef4070c21` |

Full results are in [report.json](report.json) and [hero-size/report.json](hero-size/report.json). Both final re-import passes completed with the GLB hash unchanged. Geometry density and object count can be reduced after visual acceptance; this diagnostic asset has not been optimized or measured in a browser. Combined lighting, atmosphere, motion and equal collection weighting remain for the root collection proof. No website quality or publishing approval is implied.
