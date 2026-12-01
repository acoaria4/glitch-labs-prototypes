"""Reproducible offline material/depth trial; preserves the downloaded GLB.

System Python entry point (requires existing Pillow/numpy; no installation):
  python finish_expenses_trial.py INPUT.glb OUTPUT_DIRECTORY

Only the old atlas's warm/neutral classification is retained. Old lighting,
color mottle, ORM and normal maps are replaced. This is a trial derivative,
not a claim that generated geometry or materials match the approved identity.
"""

from pathlib import Path
import argparse
import hashlib
import io
import json
import struct
import subprocess
import sys


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def color_atlas(path):
    from PIL import Image
    data = path.read_bytes()
    size, _ = struct.unpack_from("<II", data, 12)
    doc = json.loads(data[20:20 + size])
    material = doc["materials"][0]["pbrMetallicRoughness"]
    texture = doc["textures"][material["baseColorTexture"]["index"]]
    image = doc["images"][texture["source"]]
    view = doc["bufferViews"][image["bufferView"]]
    start = 20 + size + 8 + view.get("byteOffset", 0)
    return Image.open(io.BytesIO(data[start:start + view["byteLength"]])).convert("RGB")


def maps(model, output, size):
    import numpy as np
    from PIL import Image, ImageFilter
    original = np.asarray(color_atlas(model).resize((size, size), Image.Resampling.LANCZOS), dtype=np.float32) / 255
    red, green, blue = original[:, :, 0], original[:, :, 1], original[:, :, 2]
    # Technical reference uses a neutral plate, permitting a simple warm-metal seed.
    seed = ((red - blue > .055) & (green - blue > .012) & (red > green)).astype(np.uint8) * 255
    mask_image = Image.fromarray(seed).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    mask_image = mask_image.filter(ImageFilter.GaussianBlur(.45))
    mask_image.save(output / "gold-mask.png")
    mask = np.asarray(mask_image, dtype=np.float32) / 255
    rng = np.random.default_rng(20261110)
    grain = rng.normal(0, 1, (size, size)).astype(np.float32)
    brush_rows = rng.normal(0, 1, (size, 1)).astype(np.float32)
    # Deliberately tiny authored variation: no incoming shading or large mottle.
    gold = np.array([223, 187, 132], dtype=np.float32)
    plate = np.array([25, 26, 29], dtype=np.float32)
    color = plate[None, None, :] * (1 - mask[:, :, None]) + gold[None, None, :] * mask[:, :, None]
    detail = (grain * .65 * (1 - mask) + (grain * .25 + brush_rows * .7) * mask)
    color += detail[:, :, None]
    Image.fromarray(np.clip(color, 0, 255).astype(np.uint8)).save(output / "base-color.png")
    roughness = (.66 + grain * .025) * (1 - mask) + (.275 + grain * .008 + brush_rows * .012) * mask
    orm = np.empty((size, size, 3), dtype=np.uint8)
    orm[:, :, 0] = 255
    orm[:, :, 1] = np.clip(roughness * 255, 0, 255).astype(np.uint8)
    orm[:, :, 2] = np.clip(mask * 255, 0, 255).astype(np.uint8)
    Image.fromarray(orm).save(output / "orm.png")
    return {"size": size, "gold_fraction": float((mask > .5).mean()),
            "gold_srgb_bytes": gold.tolist(), "plate_srgb_bytes": plate.tolist(),
            "gold_roughness": .275, "plate_roughness": .66,
            "normal_map": None,
            "note": "UV warm/neutral seed; reviewed classifier, not a literal source-material mask. Fine authored UV grain; no geometry or brush-direction fidelity claim."}


def blender_stage(config_path):
    import bpy
    config = json.loads(config_path.read_text(encoding="utf-8"))
    model, out = Path(config["source"]), Path(config["output"])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(model))
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    material = bpy.data.materials.new("Trial champagne and graphite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    terminal = nodes.new("ShaderNodeOutputMaterial")
    links = material.node_tree.links
    links.new(bsdf.outputs["BSDF"], terminal.inputs["Surface"])
    base = nodes.new("ShaderNodeTexImage")
    base.image = bpy.data.images.load(str(out / "base-color.png"))
    base.image.colorspace_settings.name = "sRGB"
    links.new(base.outputs["Color"], bsdf.inputs["Base Color"])
    orm = nodes.new("ShaderNodeTexImage")
    orm.image = bpy.data.images.load(str(out / "orm.png"))
    orm.image.colorspace_settings.name = "Non-Color"
    separate = nodes.new("ShaderNodeSeparateColor")
    separate.mode = "RGB"
    links.new(orm.outputs["Color"], separate.inputs["Color"])
    links.new(separate.outputs["Green"], bsdf.inputs["Roughness"])
    links.new(separate.outputs["Blue"], bsdf.inputs["Metallic"])
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.data.materials.clear()
        obj.data.materials.append(material)
        for polygon in obj.data.polygons:
            polygon.material_index = 0
        obj.scale.x *= config["depth_scale"]
        obj.select_set(True)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=config["derivative"], export_format="GLB",
                             use_selection=True, export_apply=True,
                             export_materials="EXPORT", export_normals=True,
                             export_texcoords=True, export_animations=False,
                             export_cameras=False, export_lights=False,
                             export_image_format="AUTO")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--blender", type=Path, default=Path("E:/Blender 5.2/blender.exe"))
    parser.add_argument("--depth-scale", type=float, default=.45)
    parser.add_argument("--size", type=int, default=2048)
    args = parser.parse_args()
    model, out = args.model.resolve(strict=True), args.output.resolve()
    if model.suffix.lower() != ".glb" or not 0 < args.depth_scale <= 1:
        parser.error("Expected .glb and depth scale within (0,1].")
    out.mkdir(parents=True, exist_ok=True)
    before = digest(model)
    config = {"source": str(model), "output": str(out), "source_sha256": before,
              "derivative": str(out / "expenses-graphite-champagne-trial.glb"),
              "depth_scale": args.depth_scale, "maps": maps(model, out, args.size)}
    config_path = out / "finish-config.json"
    config_path.write_text(json.dumps(config, indent=2), encoding="utf-8")
    subprocess.run([str(args.blender), "--background", "--factory-startup",
                    "--python-exit-code", "1", "--python", str(Path(__file__).resolve()),
                    "--", "--blender-stage", str(config_path)], check=True)
    unchanged = digest(model) == before
    config["source_unchanged"] = unchanged
    config["derivative_sha256"] = digest(Path(config["derivative"]))
    config_path.write_text(json.dumps(config, indent=2), encoding="utf-8")
    if not unchanged:
        raise RuntimeError("Input GLB hash changed.")
    print(json.dumps({"derivative": config["derivative"], "source_unchanged": unchanged}))


if __name__ == "__main__":
    if "--blender-stage" in sys.argv:
        blender_stage(Path(sys.argv[sys.argv.index("--blender-stage") + 1]))
    else:
        main()
