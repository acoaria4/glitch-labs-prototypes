# AURA Tripo v1 — unchanged GLB review

Reviewed **10 November 2026, Asia/Calcutta**, using Blender 5.2.3 LTS / EEVEE. This is offline asset inspection only. No hero code, source-model edits, paid tools, image generation or publishing were used.

**Verdict: recognizable and genuinely dimensional; hold for refinement before approving the unchanged asset for the intended premium hero.** The right crescent edge has conspicuous pale serrations at an actual 398px object height, and the plate/material finish is rougher than the source image. A front-facing proof would work, but it does not yet meet the requested material finish across front and ±25° travel.

## Inputs and orientation

- [Actual GLB](G:/Programs/glitch-labs-prototypes/v4/assets/models/aura-tripo-v1.glb)
- [Source hero image](G:/Programs/glitch-labs-prototypes/v4/assets/icons/aura-hero-v1.png)
- [Standard review script](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review_glb.py)
- [Measured model/material report](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/report.json)
- [Topology diagnostic](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/topology.json)

**+X is the correct front direction in Blender**, with +Z up. The +X render shows the orb and upward crescent; the −X/back render is an unmarked ivory plate. Imported dimensions are X **0.23730**, Y **0.97882**, Z **0.97935**. Overall depth is approximately **24.2% of plate height**, including raised artwork. The sidewall reads relatively substantial at ±25°; this is not an almost-flat icon or an unsupported billboard.

## Visual findings

| Check | Actual evidence and judgment |
| --- | --- |
| Identity | The round gold orb above an upward crescent, ivory rounded-square plate and gold perimeter survive. Proportions are recognizable against the source. |
| Real geometry | [Neutral front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/07-front-neutral.png) preserves the orb, crescent and perimeter relief after all source materials are overridden. [Side](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/04-side.png) confirms their protrusion from the plate. The orb reads as a rounded relief disk, not a full freestanding sphere. |
| Plate | [Back](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/05-back.png) is solid and continuous; no transparent center or missing backing is visible. The front is cooler/more mottled than the source’s clean warm ivory. |
| Gold and edge finish | Brushed gold remains clear, but its grain is coarse and somewhat concentric; the source has finer, calmer brushing and cleaner highlights. Pale triangular teeth along the crescent’s outer right edge are visible in [front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/01-front.png), [right 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/03-right25.png) and the changed-light view. Bottom relief shadows are also uneven. |
| Lighting response | [Changed key light](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/06-front-second-light.png) changes broad highlights and casts the orb’s shadow toward the other side. There is real material/geometry response, though existing texture information also contributes to the look. This does not establish that every highlight is free of baked lighting. |
| ±25° travel | [Left](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/02-left25.png) and [right](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/03-right25.png) retain clear identities and plausible occlusion. They expose thick dark relief walls, uneven edge shading and a less precise rim than the source implies. |

The pale teeth are **visible rendering defects, not proven open holes**. They are greatly reduced in the neutral front, suggesting a source-material/normal/edge interaction; the exact cause has not been isolated. Avoid promising that lighting alone will fix them.

## Actual hero scale

A second unchanged-model render set uses 640×640 output. Alpha bounds above 127 put the front object at **398×398 pixels** and ±25° views at **376×398 pixels**. This is an actual approximately 400px object, not a judgment based only on enlarging a thumbnail.

- [400px front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/hero400/01-front.png)
- [400px left 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/hero400/02-left25.png)
- [400px right 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/hero400/03-right25.png)
- [400px changed light](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-v1/hero400/06-front-second-light.png)

The symbol reads well at that size, but the right-edge pale teeth remain visible. Smaller framing may hide some defects; it would not establish the continuous material detail requested for the hero. Browser lighting, perspective, compositing and mobile performance have not been tested.

## Integrity and cost

The GLB contains **1 mesh, 1 material, 28,132 source vertices and 46,772 triangles**, with three embedded **4096×4096** color/ORM/normal images and no external resources. There are no modifiers, nonfinite vertices or zero-area faces in the Blender inspection. It is one connected mesh; orb/crescent/plate are not separate animation objects.

A geometric-edge check welds duplicate positions only in analysis at a 1e−6 tolerance: **0 boundary edges**, **0 edges with more than two incident faces**, **0 degenerate triangles**, and **3 inconsistent oriented two-face edges**. This supports a closed backing rather than a plate full of holes. It does not test self-intersections, hidden internal surfaces or full production manifold quality.

File size is **9,724,452 bytes** (~9.27 MiB). The three decoded RGBA 4K textures alone are approximately **192 MiB** at base level, or ~256 MiB with full mip chains, before renderer overhead. No optimized delivery or device performance claim is made.

Both render sets completed with source hashes unchanged:

`614cd0b2266479dcd8ac5f027c6506001865de8cf6854136b30d67c4c9d0ca13`

Blender logged an extension-cache permission warning and deprecation warnings, but imported and rendered the asset successfully. No source file was repaired or overwritten.
