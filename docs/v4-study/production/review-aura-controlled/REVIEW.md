# AURA controlled v1 — native asset trial and reimport review

Prepared **10 November 2026, Asia/Calcutta**. One controlled native-geometry trial, followed by one necessary crescent-bevel refinement. No additional AI generation or paid tools were used. This work creates an offline asset master and inspection renders; it does not implement the hero or authorize publication.

**Result: a cleaner, portable candidate for the collection proof.** The solid ivory plate, domed orb, upward crescent and thin gold perimeter survive front, ±25°, changed-light and neutral-material inspection at an actual 404px object size. The Tripo version’s pale serrations, coarse normal-map grain and mottled plate are absent. Owner approval and browser/hero review remain outstanding.

## Deliverables

- [Portable GLB](G:/Programs/glitch-labs-prototypes/v4/assets/models/aura-controlled-v1.glb)
- [Reproducible native authoring script](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/build_aura_controlled.py)
- [Editable source.blend](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/aura-controlled/source.blend)
- [Source hashes and build record](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/aura-controlled/build-report.json)
- [Reimport metrics and material record](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/report.json)
- [Per-part topology diagnostic](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/topology.json)

The identity is an **approximate native reconstruction**, informed by the [existing prototype SVG](G:/Programs/glitch-labs-prototypes/v3/assets/images/aura-symbol.svg) and manually registered landmarks in [the hero target](G:/Programs/glitch-labs-prototypes/v4/assets/icons/aura-hero-v1.png). That SVG was itself a reconstruction, not the original vector master. This trial is not a claim of exact master-artwork fidelity.

## Observed appearance

| View | Evidence and conclusion |
| --- | --- |
| [Front](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/01-front.png) | Round flattened orb, upward crescent and their gap remain clear. Gold faces are smooth, ivory is continuous and the perimeter is restrained. |
| [Left 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/02-left25.png) / [right 25°](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/03-right25.png) | Shallow physical sidewalls and relief remain visible. No pale teeth, stretched source pixels or invented rear ornament are visible. Crescent tips remain smooth. |
| [Changed light](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/06-front-second-light.png) | Orb, crescent and perimeter highlights move with the key light. There are no baked input-image highlights or generated normal maps. |
| [Neutral override](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/07-front-neutral.png) | The orb/crescent relief and solid plate persist without gold/ivory color, demonstrating geometry rather than a painted face. |
| [Side](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/04-side.png) / [back](G:/Programs/glitch-labs-prototypes/docs/v4-study/production/review-aura-controlled/05-back.png) | A thin closed body, shallow raised artwork and simple ivory back are present. No transparent backing or opening is used. |

The standard 640×640 reimport renders frame the plate at **404×404px**, close to the requested 300–400px hero scale. Visual inspection used the actual rendered GLB, not only its authoring viewport.

Compared with the target PNG, the native model retains the main spacing and proportions while simplifying the surface to clean champagne metal. It **does not reproduce the target’s fine brushed-gold microtexture**. This is acceptable as a controlled clean trial at collection scale, not proof of macro-detail parity. The new crescent has a smoother authored curve and a slightly different silhouette from the approximate SVG; owner identity review should happen before treating it as a canonical mark. No exact-pixel logo match is claimed.

## Asset contract and integrity

The model uses **+X front, +Z up, +Y screen right**. The tile spans **2×2**, centered at Y/Z zero with bottom Z −1. The gold-rim body is **0.10** deep; total depth with ivory and raised orb is **0.1432**, or **7.16% of width**. The orb is a flattened domed disc, not a sphere. Gold orb, crescent, rim/body, front ivory and rear ivory are separate objects.

Two standard constant PBR materials are exported: champagne gold (linear base RGB **0.72 / 0.50 / 0.25**, metallic **1**, roughness **0.25**) and ivory enamel (linear RGB **0.87 / 0.835 / 0.76**, metallic **0**, roughness **0.30**). There are no procedural nodes requiring baking, no textures and no external resources.

Reimport reports **5 mesh objects, 15,086 triangles, 2 materials, 0 images**, no nonfinite vertices and no zero-area faces. Each part’s analysis-only position weld finds **0 boundary edges, 0 edges above two incident faces, 0 inconsistent winding edges and 0 degenerate triangles**. Layered closed parts intentionally overlap; self-intersection/Boolean-union quality was not audited.

File size is **344,044 bytes** (~336 KiB), versus the untouched Tripo model’s 9.27 MiB. No device frame-rate or browser lighting result is claimed.

Final GLB SHA-256:

`94479fcf6fd5d438fde78fba1c21520cdca3f3395c87c83f3075c5c6403a4103`

Reimport review left that file unchanged. The input SVG, target PNG and raw Tripo GLB hashes also remain unchanged. Blender’s extension-cache permission/deprecation warnings did not prevent successful export, save, reimport or rendering.
