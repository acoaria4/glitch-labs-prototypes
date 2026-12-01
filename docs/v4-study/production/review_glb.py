"""Offline model inspection only; no website code or source-asset modification.

Run with Blender, not the system Python:
  blender --background --factory-startup --python-exit-code 1 --python review_glb.py \
      -- MODEL.glb OUTPUT_DIRECTORY --front-axis=-Y

Default output: seven 768px orthographic PNGs and report.json. The input file is
hashed before/after review. Views share framing, exposure and standard lights.
Use --opaque for a plain gray background; transparency is the default. Front
means the direction from the model toward the camera, in Blender coordinates.
The glTF importer may convert the source axes: check both front and back first.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
import struct
import sys
import traceback

import bpy
from mathutils import Matrix, Vector


AXES = {
    "+X": (1, 0, 0), "-X": (-1, 0, 0),
    "+Y": (0, 1, 0), "-Y": (0, -1, 0),
    "+Z": (0, 0, 1), "-Z": (0, 0, -1),
}


def arguments():
    cli = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--front-axis", choices=AXES, default="-Y")
    parser.add_argument("--up-axis", choices=AXES, default="+Z")
    parser.add_argument("--size", type=int, default=768)
    parser.add_argument("--opaque", action="store_true")
    args = parser.parse_args(cli)
    args.model = args.model.resolve(strict=True)
    args.output = args.output.resolve()
    if args.model.suffix.lower() != ".glb":
        parser.error("The input must be a local .glb file.")
    if not 128 <= args.size <= 4096:
        parser.error("--size must be between 128 and 4096.")
    if abs(Vector(AXES[args.front_axis]).dot(Vector(AXES[args.up_axis]))) > .99:
        parser.error("Front and up axes must be perpendicular; use --up-axis if needed.")
    args.output.mkdir(parents=True, exist_ok=True)
    return args


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def glb_summary(path):
    with path.open("rb") as handle:
        magic, version, length = struct.unpack("<4sII", handle.read(12))
        if magic != b"glTF":
            raise ValueError("File does not have a GLB header.")
        chunk_length, chunk_type = struct.unpack("<II", handle.read(8))
        if chunk_type != 0x4E4F534A:
            raise ValueError("First GLB chunk is not JSON.")
        doc = json.loads(handle.read(chunk_length))
    return {
        "version": version, "declared_bytes": length,
        "asset": doc.get("asset", {}),
        "extensions_used": doc.get("extensionsUsed", []),
        "extensions_required": doc.get("extensionsRequired", []),
        "source_meshes": len(doc.get("meshes", [])),
        "source_materials": len(doc.get("materials", [])),
        "source_textures": len(doc.get("textures", [])),
        "source_images": len(doc.get("images", [])),
        "external_resources": [
            item["uri"] for category in ("buffers", "images")
            for item in doc.get(category, [])
            if "uri" in item and not item["uri"].startswith("data:")
        ],
    }


def plain(value):
    if value is None or isinstance(value, (str, bool, int, float)):
        return value
    try:
        return [float(component) for component in value]
    except (TypeError, ValueError):
        return str(value)


def material_summary(material):
    result = {"name": material.name, "use_nodes": material.use_nodes,
              "diffuse_color": list(material.diffuse_color)}
    if not material.use_nodes:
        return result
    nodes = material.node_tree.nodes
    result["image_nodes"] = [
        {"node": node.name, "image": node.image.name if node.image else None}
        for node in nodes if node.type == "TEX_IMAGE"
    ]
    result["principled"] = []
    for node in nodes:
        if node.type != "BSDF_PRINCIPLED":
            continue
        inputs = {}
        for name in ("Base Color", "Metallic", "Roughness", "Alpha", "Normal",
                     "IOR", "Transmission Weight", "Coat Weight",
                     "Emission Color", "Emission Strength"):
            socket = node.inputs.get(name)
            if socket is not None:
                inputs[name] = {
                    "default": plain(getattr(socket, "default_value", None)),
                    "links": [
                        {"node": link.from_node.name, "socket": link.from_socket.name}
                        for link in socket.links
                    ],
                }
        result["principled"].append({"node": node.name, "inputs": inputs})
    return result


def inspect_model(meshes):
    corners = [obj.matrix_world @ Vector(corner) for obj in meshes for corner in obj.bound_box]
    if not corners or not all(math.isfinite(component) for p in corners for component in p):
        raise ValueError("Model has no finite mesh bounds.")
    low = Vector(tuple(min(p[axis] for p in corners) for axis in range(3)))
    high = Vector(tuple(max(p[axis] for p in corners) for axis in range(3)))
    center = (low + high) / 2
    radius = max((point - center).length for point in corners)
    if radius <= 0:
        raise ValueError("Model bounds have zero size.")
    entries = []
    for obj in meshes:
        data = obj.data
        data.calc_loop_triangles()
        entries.append({
            "object": obj.name, "mesh": data.name,
            "vertices": len(data.vertices), "faces": len(data.polygons),
            "triangles": len(data.loop_triangles),
            "nonfinite_vertices": sum(
                not all(math.isfinite(c) for c in vertex.co) for vertex in data.vertices
            ),
            "zero_area_faces": sum(polygon.area == 0 for polygon in data.polygons),
            "world_matrix": [list(row) for row in obj.matrix_world],
            "material_slots": [slot.material.name if slot.material else None for slot in obj.material_slots],
            "modifiers": [modifier.type for modifier in obj.modifiers],
            "hidden_for_render": obj.hide_render,
        })
    materials = sorted({slot.material for obj in meshes for slot in obj.material_slots
                        if slot.material}, key=lambda item: item.name)
    images = list(bpy.data.images)
    summary = {
        "bounds": {"minimum": list(low), "maximum": list(high),
                   "dimensions": list(high - low), "center": list(center), "radius": radius},
        "mesh_objects": entries,
        "totals": {"objects": len(meshes), "unique_meshes": len({obj.data for obj in meshes}),
                   "faces_including_instances": sum(entry["faces"] for entry in entries),
                   "triangles_including_instances": sum(entry["triangles"] for entry in entries),
                   "materials": len(materials), "images": len(images)},
        "materials": [material_summary(material) for material in materials],
        "images": [{"name": img.name, "size": list(img.size), "channels": img.channels,
                    "source": img.source, "has_data": img.has_data,
                    "colorspace": img.colorspace_settings.name, "alpha_mode": img.alpha_mode,
                    "packed": bool(img.packed_file),
                    "filepath": img.filepath[:500]} for img in images],
        "count_note": "Base mesh data; instances counted separately in totals. Modifiers are listed, not applied.",
    }
    return summary, center, radius


def aim(obj, target):
    obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()


def area_light(name, position, target, energy, size):
    data = bpy.data.lights.new(name=name, type="AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = position
    aim(obj, target)
    return obj


def review(args, report):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(args.model))
    bpy.context.view_layer.update()
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    report["model"], center, radius = inspect_model(meshes)
    # Imported scene cameras/lights should not affect these standardized diagnostics.
    for obj in list(bpy.context.scene.objects):
        if obj.type in {"CAMERA", "LIGHT"}:
            bpy.data.objects.remove(obj, do_unlink=True)

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = scene.render.resolution_y = args.size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = not args.opaque
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0
    scene.view_settings.gamma = 1
    world = bpy.data.worlds.new("Review neutral world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (.12, .12, .12, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = .35
    scene.world = world

    front = Vector(AXES[args.front_axis])
    up = Vector(AXES[args.up_axis])
    right = up.cross(front).normalized()
    key = area_light("Review key", center + radius * (front * 3 - right * 2 + up * 2.6),
                     center, 900 * radius ** 2, radius * 2.5)
    area_light("Review fill", center + radius * (front * 2 + right * 2 + up * .5),
               center, 300 * radius ** 2, radius * 3)
    area_light("Review edge", center + radius * (-front * 2 + up * 2 + right),
               center, 650 * radius ** 2, radius * 2)
    camera_data = bpy.data.cameras.new("Review camera")
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = radius * 2.24
    camera_data.clip_start = max(radius * .001, .000001)
    camera_data.clip_end = max(radius * 100, 1)
    camera = bpy.data.objects.new("Review camera", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera

    neutral = bpy.data.materials.new("Review neutral diagnostic")
    neutral.use_nodes = True
    bsdf = neutral.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (.45, .45, .45, 1)
    bsdf.inputs["Metallic"].default_value = 0
    bsdf.inputs["Roughness"].default_value = .55
    report["review"] = {"engine": scene.render.engine, "blender": bpy.app.version_string,
                        "projection": "orthographic", "size": args.size,
                        "front_axis": args.front_axis, "up_axis": args.up_axis,
                        "transparent": not args.opaque, "renders": []}

    def render(name, degrees, neutral_override=False):
        direction = Matrix.Rotation(math.radians(degrees), 4, up) @ front
        camera.location = center + direction * radius * 5
        # Explicit up supports models whose front is +/-Z as well as the default -Y.
        view_right = up.cross(direction).normalized()
        view_up = direction.cross(view_right).normalized()
        camera.rotation_euler = Matrix((view_right, view_up, direction)).transposed().to_euler()
        scene.view_layers[0].material_override = neutral if neutral_override else None
        target = args.output / f"{name}.png"
        scene.render.filepath = str(target)
        bpy.ops.render.render(write_still=True)
        report["review"]["renders"].append({"file": str(target), "yaw_degrees": degrees,
                                           "neutral_override": neutral_override})

    for name, degrees in (("01-front", 0), ("02-left25", -25), ("03-right25", 25),
                          ("04-side", 90), ("05-back", 180)):
        render(name, degrees)
    key.location = center + radius * (front * 1.2 + right * 3 + up * 1.4)
    key.data.size = radius * 1.5
    aim(key, center)
    render("06-front-second-light", 0)
    # Restore the standard rig for a geometry-focused gray-material diagnostic.
    key.location = center + radius * (front * 3 - right * 2 + up * 2.6)
    key.data.size = radius * 2.5
    aim(key, center)
    render("07-front-neutral", 0, neutral_override=True)
    scene.view_layers[0].material_override = None


def main():
    args = arguments()
    original_hash = sha256(args.model)
    report = {"source": str(args.model), "source_bytes": args.model.stat().st_size,
              "sha256_before": original_hash, "status": "started"}
    try:
        report["glb"] = glb_summary(args.model)
        if report["glb"]["external_resources"]:
            raise ValueError("GLB references external resources; provide a self-contained review asset.")
        review(args, report)
        report["status"] = "complete"
    except Exception:
        report["status"] = "failed"
        report["error"] = traceback.format_exc()
        raise
    finally:
        report["sha256_after"] = sha256(args.model)
        report["source_unchanged"] = report["sha256_after"] == original_hash
        (args.output / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        print("ASSET_REVIEW", json.dumps({"status": report["status"], "output": str(args.output),
                                          "source_unchanged": report["source_unchanged"]}))
    if not report["source_unchanged"]:
        raise RuntimeError("Source-file hash changed during review.")


if __name__ == "__main__":
    main()
