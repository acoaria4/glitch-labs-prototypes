# Lumen Tripo v1 offline model review

10 November 2026, Asia/Calcutta. Review of the generated website presentation asset only. No source icon, GLB, native app or website runtime was modified.

## Verdict

**Candidate for geometry refinement; not ready for the approved hero material standard.** The book and stars are genuine raised geometry, not only a picture on a flat plaque. The identity is recognizable at a 320px icon width. However, blotchy material faces, uneven plated outlines and faceted surface patches remain visible at that size. The clean brushed metal, saturated enamel and precise edges of the [reference icon](../../../../v4/assets/icons/lumen-hero-v1.png) have not been matched. Keep the original/refreshed raster available for a frontal hero until this model passes a corrected material and surface review. Do not present this result as final or as comparable Cartier craft.

## Evidence and method

The existing [review script](../review_glb.py) imported the self-contained GLB into Blender 5.2.3 LTS, with +X front and +Z up. Seven orthographic views use standardized area lights and AgX: front, +/-25 degrees, side, back, changed key light and a neutral material override. An additional [hero-size set](hero-size/) uses the same rig at 512px canvas size; its front icon occupies 320 x 321 pixels at alpha above 127. These smaller images were inspected directly, rather than judging only enlarged renders.

| Question | Observation and evidence |
| --- | --- |
| Identity | [Front](01-front.png) retains three four-point stars, four small diagonal rays, a central blue oval binding and the open layered book. The left half has pale, cyan/blue and deeper-blue tiers; the right half has pale, gold, orange and pink tiers. Four broad visible tiers per half, including the outer/backing region, remain distinguishable. No missing star or swapped page color was found. |
| Real geometry | [Neutral override](07-front-neutral.png), [left 25 degrees](02-left25.png), [right 25 degrees](03-right25.png) and [side](04-side.png) show raised stars/rays, stepped leaf relief, the oval and a plaque with actual thickness. This is one mesh with relief; it does not establish independently separated or articulating paper leaves. |
| Shape quality | The whole rounded-square outline is coherent. Small plated contours around the large star, diagonal rays, page edges and binding are uneven. At shallow angles, the star sidewalls and leaf lips look rough and irregular. The lower/right plaque also reveals broad faceted shading patches. The neutral view confirms that the silhouette/relief survives removing the source color, although some colored outlines and fine surface character are texture dependent. |
| Materials | [Front](01-front.png) and [changed light](06-front-second-light.png) respond to lighting and carry cast/contact shading. They look like worn or painted metal: mottled pink, grayish pale pages, uneven gold borders and soft/patchy color. The source's clean pink enamel and crisp continuous brushed-metal highlights are lost. The changed light does not repair that discrepancy. |
| Actual hero scale | [320px front](hero-size/01-front.png), [shallow view](hero-size/02-left25.png) and [changed light](hero-size/06-front-second-light.png) remain readable, but the rough star borders, blotchy pink and washed-out page materials are still visible. Reducing size helps fine noise; it does not establish the intended finish. |
| Holes and hidden views | No obvious through-hole or missing section is visible in the seven rendered views. This is a visual observation, not a watertight-topology certification. The [back](05-back.png) is a blank pink rounded plate with gold perimeter: generated hidden-surface interpretation, not a supplied brand view. |

The jagged model contours above are opaque geometry/material issues, distinct from low-alpha exterior flecks in the input PNG. Cleaning image alpha alone would not repair them.

## Technical results

| Metric | Result |
| --- | --- |
| File | `v4/assets/models/lumen-tripo-v1.glb` |
| File size | 9,209,212 bytes |
| Meshes / materials | 1 mesh object, 1 material, no modifiers |
| Vertices / triangles | 28,162 vertices; 47,991 triangles |
| Geometry sanity | 0 nonfinite vertices; 0 zero-area faces reported |
| Dimensions in imported coordinates | X 0.166756; Y 0.979245; Z 0.979736 |
| Embedded textures | Three 4096 x 4096 images: color, ORM and normal; no external resources |
| Material wiring | Color texture to base color; ORM channels to metallic/roughness; normal texture through Normal Map node; opaque alpha |
| Source hash | `5b1963ca9800b978a80494d327cffdae67eddef74d2dab6434efd0834e4fd5c9` before and after both render passes |

Full metrics and source-integrity evidence are in [report.json](report.json) and [hero-size/report.json](hero-size/report.json). Render completion and hash comparison passed. Browser performance, final hero illumination, selection motion and device behavior were not tested by this offline review.

## Required correction before acceptance

1. Keep the recognizable three stars, four rays, page tiers and binding; clean their edge loops, sidewalls and bevel continuity rather than adding more decorative detail.
2. Restore a clean pink enamel field, pale upper leaves and vivid blue/gold/orange layers. Remove unintended mottling and scratched/worn border character. Separate metal response from enamel and page regions in the material data even if delivered as one material with maps.
3. Repair broad faceted shading on the plaque and uneven transitions around the relief; verify both neutral geometry and material views afterward.
4. Repeat the 320-400px frontal/shallow and changed-light review against the reference. A new attractive front render alone will not establish successful relighting or clean shallow angles.

No paid service or generation was invoked for this review. The Blender process reported that its user extension cache was not writable; all requested review renders and JSON reports nevertheless completed inside this authorized directory.
