"""Build a versioned controlled Expenses asset.

Run through Blender: --background --factory-startup --python-exit-code 1
  --python make_expenses_controlled.py -- REPOSITORY_ROOT [--version {1,2}]

Identity geometry starts from the historical reconstructed SVG. E and stud
placement are independently registered to measured bounds of expenses-hero-v1.
This is a dimensional interpretation, not a supplied production master.
"""

from pathlib import Path
import argparse
import hashlib
import json
import math
import re
import struct
import sys
import xml.etree.ElementTree as ET

import bpy
import bmesh
from mathutils import Matrix, Vector


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def parse_path(data):
    tokens = re.findall(r"[MLHVCZ]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?", data)
    i, command, current = 0, None, None
    anchors, segments = [], []

    def numbers(count):
        nonlocal i
        values = tuple(float(value) for value in tokens[i:i + count])
        if len(values) != count:
            raise ValueError("Incomplete SVG coordinates")
        i += count
        return values

    while i < len(tokens):
        if tokens[i] in {"M", "L", "H", "V", "C", "Z"}:
            command = tokens[i]
            i += 1
        if command == "M":
            current = numbers(2)
            if anchors:
                raise ValueError("This review expects one E outline.")
            anchors.append(current)
            command = "L"
            continue
        if command == "Z":
            segments.append((current, anchors[0], anchors[0]))
            break
        if command == "L":
            target = numbers(2)
            controls = (current, target)
        elif command == "H":
            target = (numbers(1)[0], current[1])
            controls = (current, target)
        elif command == "V":
            target = (current[0], numbers(1)[0])
            controls = (current, target)
        elif command == "C":
            values = numbers(6)
            controls, target = (values[:2], values[2:4]), values[4:6]
        else:
            raise ValueError(f"Unsupported SVG command {command!r}")
        segments.append((controls[0], controls[1], target))
        anchors.append(target)
        current = target
    if len(segments) != len(anchors):
        raise ValueError("E outline did not close correctly.")
    return anchors, segments


LOCAL_TO_WORLD = Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def curve_solid(name, anchors, segments, extrude, bevel, depth_center, material):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "2D"
    curve.resolution_u = 36
    curve.render_resolution_u = 36
    curve.fill_mode = "BOTH"
    curve.extrude = extrude
    curve.bevel_depth = bevel
    curve.bevel_resolution = 5
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(anchors) - 1)
    spline.use_cyclic_u = True
    for point, coordinate in zip(spline.bezier_points, anchors):
        point.co = (*coordinate, 0)
        point.handle_left_type = point.handle_right_type = "FREE"
        point.handle_left = point.handle_right = point.co
    for i, (first, second, target) in enumerate(segments):
        spline.bezier_points[i].handle_right = (*first, 0)
        spline.bezier_points[(i + 1) % len(anchors)].handle_left = (*second, 0)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = LOCAL_TO_WORLD.copy()
    obj.location.x = depth_center
    obj.data.materials.append(material)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.view_layer.objects.active
    # Keep planar caps genuinely planar; smooth the native rounded bevel strips.
    for polygon in obj.data.polygons:
        polygon.use_smooth = abs(polygon.normal.z) < .99999
    # Tessellate caps explicitly so collinear SVG/curve samples do not become
    # zero-area triangles in the portable exporter. They have no visible area.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    # Welding below one millionth of the 2-unit plate also avoids triangles
    # collapsing when the exporter stores coordinates as 32-bit floats.
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-6)
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    # Near-collinear straight-curve cap samples can carry float noise before
    # axis conversion. Below 1e-7 square units they contain no useful detail.
    zero_area = [face for face in bm.faces if face.calc_area() <= 1e-7]
    if zero_area:
        bmesh.ops.delete(bm, geom=zero_area, context="FACES_ONLY")
    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    return obj


def rounded_square(half, radius):
    k = .5522847498307936
    a = [(-half + radius, -half), (half - radius, -half),
         (half, -half + radius), (half, half - radius),
         (half - radius, half), (-half + radius, half),
         (-half, half - radius), (-half, -half + radius)]
    segments = []
    for i in range(8):
        end = a[(i + 1) % 8]
        if i % 2 == 0:
            segments.append((a[i], end, end))
        else:
            controls = {
                1: ((half - radius + k * radius, -half), (half, -half + radius - k * radius)),
                3: ((half, half - radius + k * radius), (half - radius + k * radius, half)),
                5: ((-half + radius - k * radius, half), (-half, half - radius + k * radius)),
                7: ((-half, -half + radius - k * radius), (-half + radius - k * radius, -half)),
            }[i]
            segments.append((*controls, end))
    return a, segments


def sampled_outline(anchors, segments):
    outline = []
    for start, (first, second, end) in zip(anchors, segments):
        outline.append(Vector(start))
        if first == start and second == end:
            continue
        a, b, c, d = map(Vector, (start, first, second, end))
        for step in range(1, 36):
            t = step / 36
            s = 1 - t
            outline.append(s**3 * a + 3 * s**2 * t * b + 3 * s * t**2 * c + t**3 * d)
    area = sum(point.cross(outline[(i + 1) % len(outline)]) for i, point in enumerate(outline))
    if area < 0:
        outline.reverse()
    return outline


def profile_solid(name, anchors, segments, back, front, bevel, material, outset=0):
    """Make closed bevel rings and planar caps from one registered outline."""
    outline = sampled_outline(anchors, segments)
    offsets = []
    for i, point in enumerate(outline):
        incoming = (point - outline[i - 1]).normalized()
        outgoing = (outline[(i + 1) % len(outline)] - point).normalized()
        # Offset-line intersection at the vertex, including concave corners.
        bisector = Vector((incoming.y + outgoing.y, -incoming.x - outgoing.x))
        offsets.append(bisector / (1 + incoming.dot(outgoing)))

    angles = [math.pi * step / 16 for step in range(9)]
    profile = [
        (back + bevel * (1 - math.cos(angle)), outset - bevel * (1 - math.sin(angle)))
        for angle in angles
    ]
    profile.extend(
        (front - bevel * (1 - math.sin(angle)), outset - bevel * (1 - math.cos(angle)))
        for angle in angles
    )
    vertices = []
    for depth, offset in profile:
        vertices.extend((depth, *(point + direction * offset))
                        for point, direction in zip(outline, offsets))
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    for ring in range(len(profile) - 1):
        start = ring * count
        for index in range(count):
            next_index = (index + 1) % count
            faces.append((start + index, start + next_index,
                          start + count + next_index, start + count + index))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    for polygon in mesh.polygons[1:-1]:
        polygon.use_smooth = True
    # Preserve the registered corners of the angled E tips while smoothing
    # the radius of the bevel. This keeps long highlights continuous.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.normal_update()
    for edge in bm.edges:
        edge.smooth = edge.calc_face_angle(0) < math.radians(55)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj


def material(name, color, metallic, roughness):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    bsdf = result.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return result


def stud(name, screen_y, screen_z, material, radius=.0512, height=.040,
         bevel=.011, radial_segments=96, arc_segments=8, base=.050):
    profile = [(radius - bevel, 0)]
    for i in range(1, arc_segments + 1):
        angle = i / arc_segments * math.pi / 2
        profile.append((radius - bevel + bevel * math.sin(angle), bevel - bevel * math.cos(angle)))
    profile.append((radius, height - bevel))
    for i in range(1, arc_segments + 1):
        angle = i / arc_segments * math.pi / 2
        profile.append((radius - bevel + bevel * math.cos(angle), height - bevel + bevel * math.sin(angle)))
    vertices = [(base, screen_y, screen_z)]
    for rad, depth in profile:
        for j in range(radial_segments):
            angle = j / radial_segments * math.tau
            vertices.append((base + depth, screen_y + rad * math.cos(angle), screen_z + rad * math.sin(angle)))
    vertices.append((base + height, screen_y, screen_z))
    faces = []
    for j in range(radial_segments):
        next_j = (j + 1) % radial_segments
        faces.append((0, 1 + next_j, 1 + j))
    for ring in range(len(profile) - 1):
        for j in range(radial_segments):
            next_j = (j + 1) % radial_segments
            a, b = 1 + ring * radial_segments, 1 + (ring + 1) * radial_segments
            faces.append((a + j, a + next_j, b + next_j, b + j))
    last = 1 + (len(profile) - 1) * radial_segments
    for j in range(radial_segments):
        faces.append((len(vertices) - 1, last + j, last + (j + 1) % radial_segments))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = len(polygon.vertices) == 4
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj


def add_grain(tile, material, roughness):
    import numpy as np
    size = 512
    rng = np.random.default_rng(20261110)
    values = np.clip(roughness + rng.normal(0, .007, (size, size)), 0, 1).astype(np.float32)
    pixels = np.ones((size, size, 4), dtype=np.float32)
    pixels[:, :, :3] = values[:, :, None]
    image = bpy.data.images.new("Expenses subtle graphite roughness", size, size, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    image.update()
    texture = material.node_tree.nodes.new("ShaderNodeTexImage")
    texture.image = image
    material.node_tree.links.new(texture.outputs["Color"], material.node_tree.nodes.get("Principled BSDF").inputs["Roughness"])
    for old in list(tile.data.uv_layers):
        tile.data.uv_layers.remove(old)
    uv = tile.data.uv_layers.new(name="Graphite planar grain")
    for loop in tile.data.loops:
        co = tile.matrix_world @ tile.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (co.y / 2 + .5, co.z / 2 + .5)


def prune_export_collapses(path):
    """Remove only triangles that collapse after glTF float/axis conversion."""
    import numpy as np
    raw = path.read_bytes()
    json_size, _ = struct.unpack_from("<II", raw, 12)
    doc = json.loads(raw[20:20 + json_size])
    binary = bytearray(raw[28 + json_size:])
    removed = 0
    for mesh in doc["meshes"]:
        for primitive in mesh["primitives"]:
            position = doc["accessors"][primitive["attributes"]["POSITION"]]
            view = doc["bufferViews"][position["bufferView"]]
            coords = np.ndarray((position["count"], 3), np.float32, binary,
                                view.get("byteOffset", 0) + position.get("byteOffset", 0),
                                strides=(view.get("byteStride", 12), 4))
            accessor = doc["accessors"][primitive["indices"]]
            view = doc["bufferViews"][accessor["bufferView"]]
            offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
            dtype = {5123: "<u2", 5125: "<u4"}[accessor["componentType"]]
            indices = np.frombuffer(binary, dtype=dtype, count=accessor["count"], offset=offset).reshape(-1, 3)
            cross = np.cross(coords[indices[:, 1]] - coords[indices[:, 0]], coords[indices[:, 2]] - coords[indices[:, 0]])
            keep = np.linalg.norm(cross, axis=1) > 0
            if keep.all():
                continue
            removed += int((~keep).sum())
            clean = indices[keep].ravel().copy()
            encoded = clean.tobytes()
            binary[offset:offset + len(encoded)] = encoded
            accessor["count"] = len(clean)
            accessor["min"], accessor["max"] = [int(clean.min())], [int(clean.max())]
    encoded_json = json.dumps(doc, separators=(",", ":")).encode()
    encoded_json += b" " * (-len(encoded_json) % 4)
    binary += b"\0" * (-len(binary) % 4)
    total = 12 + 8 + len(encoded_json) + 8 + len(binary)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, total) +
                     struct.pack("<II", len(encoded_json), 0x4E4F534A) + encoded_json +
                     struct.pack("<II", len(binary), 0x004E4942) + binary)
    return removed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repository", type=Path)
    parser.add_argument("--version", type=int, choices=(1, 2), default=1)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    root = args.repository.resolve(strict=True)
    version = f"v{args.version}"
    source_svg = root / "v3/assets/images/expenses-symbol.svg"
    reference = root / "v4/assets/icons/expenses-hero-v1.png"
    out = root / f"docs/v4-study/production/controlled-expenses-{version}"
    out.mkdir(parents=True, exist_ok=True)
    model_path = root / f"v4/assets/models/expenses-controlled-{version}.glb"
    protected_inputs = [source_svg, reference]
    if args.version == 2:
        protected_inputs.extend((
            root / "v4/assets/models/expenses-controlled-v1.glb",
            root / "docs/v4-study/production/controlled-expenses-v1/expenses-controlled-v1.blend",
        ))
        # Widen the reflecting edge on both solids while keeping the same 2-unit
        # plate silhouette and seating the relief slightly into the plate.
        tile_extrude, tile_bevel, corner_radius = .027, .028, .380
        e_extrude, e_bevel, e_center = .017, .022, .087
        graphite_roughness = .59
        stud_profile = dict(height=.046, bevel=.014, radial_segments=64, arc_segments=6, base=.052)
    else:
        tile_extrude, tile_bevel, corner_radius = .035, .015, .365
        e_extrude, e_bevel, e_center = .013, .007, .070
        graphite_roughness = .65
        stud_profile = dict(height=.040)
    originals = {str(path): sha(path) for path in protected_inputs}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gold = material("Champagne metal", (.72, .50, .25), 1, .25)
    graphite = material("Matte graphite", (.009, .010, .013), 0, graphite_roughness)

    tile_name = "Expenses solid graphite tile"
    tile_half_depth = tile_extrude + tile_bevel
    if args.version == 2:
        anchors, segments = rounded_square(1, corner_radius)
        tile = profile_solid(tile_name, anchors, segments, -tile_half_depth,
                             tile_half_depth, tile_bevel, graphite)
    else:
        anchors, segments = rounded_square(1 - tile_bevel, corner_radius)
        tile = curve_solid(tile_name, anchors, segments, tile_extrude, tile_bevel, 0, graphite)
    add_grain(tile, graphite, graphite_roughness)
    doc = ET.parse(source_svg).getroot()
    path = doc.find("{http://www.w3.org/2000/svg}path").attrib["d"]
    anchors, segments = parse_path(path)

    def fit_e(point):
        u, v = point
        pixel_x = 278 + (u - 31) * (705 / 180)
        pixel_y = 300 + (v - 31) * (685 / 201)
        # The historical SVG's lower arm is overlong. Register its two tip
        # endpoints to the actual PNG instead of preserving that approximation.
        if (u, v) == (172, 214):
            pixel_x = 800
        elif (u, v) == (160, 232):
            pixel_x = 760
        return ((pixel_x - 624.5) / 527.5, (643.5 - pixel_y) / 525.5)

    anchors = [fit_e(point) for point in anchors]
    segments = [tuple(fit_e(point) for point in segment) for segment in segments]
    e_name = "Expenses filled E"
    if args.version == 2:
        half_relief = e_extrude + e_bevel
        profile_solid(e_name, anchors, segments, e_center - half_relief,
                      e_center + half_relief, e_bevel, gold, outset=.007)
    else:
        curve_solid(e_name, anchors, segments, e_extrude, e_bevel, e_center, gold)
    circles = doc.findall(".//{http://www.w3.org/2000/svg}circle")
    if len(circles) != 9:
        raise ValueError("Expected exactly nine supplied reconstruction circles.")
    for i, circle in enumerate(circles):
        cx, cy = float(circle.attrib["cx"]), float(circle.attrib["cy"])
        pixel_x = 873.2 + (cx - 197) * (78.7 / 23)
        pixel_y = 775.8 + (cy - 155) * (69.3 / 21)
        stud(f"Expenses stud {i + 1:02d}", (pixel_x - 624.5) / 527.5,
             (643.5 - pixel_y) / 525.5, gold, **stud_profile)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="SELECT")
    blend_path = out / f"expenses-controlled-{version}.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), check_existing=False)
    bpy.ops.export_scene.gltf(filepath=str(model_path), export_format="GLB", use_selection=True,
                             export_apply=True, export_materials="EXPORT", export_normals=True,
                             export_texcoords=True, export_animations=False, export_cameras=False,
                             export_lights=False, export_image_format="AUTO")
    export_collapses_removed = prune_export_collapses(model_path)
    metadata = {
        "status": "controlled asset trial; review pending", "blender": bpy.app.version_string,
        "sources": originals, "source_unchanged": all(sha(Path(path)) == value for path, value in originals.items()),
        "reference_solid_plate_bounds_pixels": [97, 118, 1152, 1169],
        "reference_e_bounds_pixels": [278, 300, 983, 985],
        "registration": "E outline and nine-circle group fit separately to measured reference positions; SVG is an earlier reconstruction, not supplied production vector.",
        "lower_arm_tip_registration_pixels": [[800, 923.66], [760, 985]],
        "gold_linear": [.72, .50, .25], "gold_metallic": 1, "gold_roughness": .25,
        "graphite_linear": [.009, .010, .013],
        "graphite_roughness": f"{graphite_roughness} +/- .007 authored 512px variation",
        "tile_target": {"width": 2, "height": 2, "depth": 2 * tile_half_depth, "bevel": tile_bevel},
        "e_relief": round(e_center + e_extrude + e_bevel - tile_half_depth, 6), "e_bevel": e_bevel,
        "stud_count": 9, "stud_radius": .0512, "stud_height": stud_profile["height"],
        "zero_area_export_triangles_removed": export_collapses_removed,
        "front": "+X", "up": "+Z", "screen_right": "+Y", "back": "plain graphite; no repeated emblem",
        "blend": str(blend_path), "glb": str(model_path), "glb_sha256": sha(model_path),
    }
    if not metadata["source_unchanged"]:
        raise RuntimeError("An Expenses source or earlier version changed during export.")
    if args.version == 1:
        (out / "provenance.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print("CONTROLLED_ASSET", json.dumps(metadata))


if __name__ == "__main__":
    main()
