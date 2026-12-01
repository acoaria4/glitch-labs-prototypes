"""One bounded offline native-geometry AURA asset trial, not website code.

Run in Blender:
  blender --background --factory-startup --python-exit-code 1 --python build_aura_controlled.py

The old prototype SVG is an approximate reconstruction, not an original master.
This clean native version uses that identity and manually registered landmarks
from aura-hero-v1.png. No generated surface map or source asset is modified.
Coordinates: plate 2x2; +X front, +Z up, +Y screen right.
"""

from pathlib import Path
import hashlib
import json
import math

import bpy
import bmesh
from mathutils import Matrix, Vector


ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "docs/v4-study/production/aura-controlled"
GLB = ROOT / "v4/assets/models/aura-controlled-v1.glb"
INPUTS = [ROOT / "v3/assets/images/aura-symbol.svg",
          ROOT / "v4/assets/icons/aura-hero-v1.png",
          ROOT / "v4/assets/models/aura-tripo-v1.glb"]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def material(name, color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    mat.diffuse_color = (*color, 1)
    return mat


def mesh_object(name, vertices, faces, mat, flat_caps=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for polygon in mesh.polygons:
        polygon.use_smooth = not (flat_caps and len(polygon.vertices) > 4)
    return obj


def round_outline(half, radius, steps=32):
    points = []
    # Counterclockwise in screen coordinates; caps are recalculated afterward.
    for cy, cz, start in ((half-radius, half-radius, 0),
                          (-half+radius, half-radius, 90),
                          (-half+radius, -half+radius, 180),
                          (half-radius, -half+radius, 270)):
        for j in range(steps):
            angle = math.radians(start + 90*j/steps)
            points.append((cy+radius*math.cos(angle), cz+radius*math.sin(angle)))
    return points


def rounded_solid(name, rings, mat):
    vertices = []
    for x, half, radius in rings:
        vertices.extend((x, y, z) for y, z in round_outline(half, radius))
    n = len(vertices) // len(rings)
    faces = [tuple(range(n-1, -1, -1))]
    for k in range(len(rings)-1):
        for j in range(n):
            nxt = (j+1) % n
            faces.append((k*n+j, k*n+nxt, (k+1)*n+nxt, (k+1)*n+j))
    faces.append(tuple((len(rings)-1)*n+j for j in range(n)))
    return mesh_object(name, vertices, faces, mat)


def domed_disc(mat):
    # A low-relief rounded disk: short sidewall, small rolled rim and broad dome.
    # Target landmarks are normalized from the source plate, not a full sphere.
    center_y, center_z = -.008, .207
    rings = [(.053, .416), (.056, .423), (.063, .427),
             (.074, .427), (.080, .421), (.083, .37),
             (.087, .28), (.090, .16), (.091, .04)]
    steps = 192
    vertices = []
    for x, radius in rings:
        vertices.extend((x, center_y+radius*math.cos(2*math.pi*j/steps),
                         center_z+radius*math.sin(2*math.pi*j/steps))
                        for j in range(steps))
    faces = [tuple(range(steps-1, -1, -1))]
    for k in range(len(rings)-1):
        for j in range(steps):
            nxt = (j+1) % steps
            faces.append((k*steps+j, k*steps+nxt, (k+1)*steps+nxt, (k+1)*steps+j))
    tip = len(vertices)
    vertices.append((.0912, center_y, center_z))
    for j in range(steps):
        faces.append(((len(rings)-1)*steps+j,
                      (len(rings)-1)*steps+(j+1) % steps, tip))
    return mesh_object("AURA gold flattened domed orb", vertices, faces, mat)


def crescent(mat):
    # Native closed cubic path, informed by the prototype SVG and registered to
    # the actual PNG's outer width, soft tips, inner arc and lower landing.
    start = (-.548, .400)
    segments = [
        ((-.710, .190), (-.785, -.075), (-.700, -.300)),
        ((-.585, -.565), (-.310, -.700), (0, -.700)),
        ((.310, -.700), (.585, -.565), (.700, -.300)),
        ((.785, -.075), (.710, .190), (.548, .400)),
        ((.543, .409), (.538, .404), (.541, .394)),
        ((.577, .145), (.516, -.078), (.360, -.230)),
        ((.170, -.416), (-.170, -.416), (-.360, -.230)),
        ((-.516, -.078), (-.577, .145), (-.541, .394)),
        ((-.538, .404), (-.543, .409), start),
    ]
    curve = bpy.data.curves.new("AURA smooth upward crescent cubic path", "CURVE")
    curve.dimensions = "2D"
    curve.resolution_u = 32
    curve.fill_mode = "BOTH"
    curve.extrude = .011
    curve.bevel_depth = .007
    curve.bevel_resolution = 5
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(segments)-1)
    points = [start] + [segment[2] for segment in segments[:-1]]
    for i, point in enumerate(spline.bezier_points):
        point.co = (*points[i], 0)
        point.handle_left_type = point.handle_right_type = "FREE"
        prev = segments[i-1]
        point.handle_left = (*prev[1], 0)
        point.handle_right = (*segments[i][0], 0)
    spline.use_cyclic_u = True
    obj = bpy.data.objects.new("AURA gold upward crescent", curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = Matrix(((0, 0, 1, .068),
                               (1, 0, 0, 0),
                               (0, 1, 0, 0),
                               (0, 0, 0, 1)))
    curve.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.object
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.select_set(False)
    return obj


def light(name, position, energy, size, target=(0, 0, 0)):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.shape, data.size = energy, "DISK", size
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = position
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z", "Y").to_euler()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    before = {str(path): digest(path) for path in INPUTS}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gold = material("AURA fine champagne gold - portable PBR", (.72, .50, .25), 1, .25)
    ivory = material("AURA warm ivory enamel - portable PBR", (.87, .835, .76), 0, .30)
    parts = []
    parts.append(rounded_solid("AURA solid shallow gold-rim body", [
        (-.050, .988, .348), (-.047, .997, .357), (-.040, 1, .360),
        (.040, 1, .360), (.047, .997, .357), (.050, .988, .348)], gold))
    parts.append(rounded_solid("AURA solid ivory front plate", [
        (.041, .977, .337), (.045, .982, .342), (.049, .982, .342),
        (.052, .978, .338)], ivory))
    parts.append(rounded_solid("AURA solid ivory rear inset", [
        (-.052, .978, .338), (-.049, .982, .342), (-.045, .982, .342),
        (-.041, .977, .337)], ivory))
    parts.append(domed_disc(gold))
    parts.append(crescent(gold))
    for obj in parts:
        obj["asset_role"] = "Offline AURA controlled trial; approximate identity reconstruction"
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True,
                             export_apply=True, export_materials="EXPORT", export_normals=True,
                             export_animations=False, export_cameras=False, export_lights=False)
    bpy.ops.object.select_all(action="DESELECT")
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "AgX"
    world = bpy.data.worlds.new("Neutral asset studio")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (.12, .12, .12, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = .35
    scene.world = world
    light("Broad neutral softbox", (5, -3, 4), 1800, 4)
    light("Neutral fill", (3, 4, 1), 600, 4)
    light("Soft rim", (-3, 2, 3), 900, 3)
    camera_data = bpy.data.cameras.new("Asset review camera")
    camera_data.type, camera_data.ortho_scale = "ORTHO", 2.7
    camera = bpy.data.objects.new("Asset review camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = (6, 0, 0)
    camera.rotation_euler = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_euler()
    scene.camera = camera
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "source.blend"))
    unchanged = all(digest(Path(path)) == value for path, value in before.items())
    report = {"source_hashes": before, "sources_unchanged": unchanged,
              "output": str(GLB), "sha256": digest(GLB), "bytes": GLB.stat().st_size,
              "front_axis": "+X", "up_axis": "+Z", "screen_right": "+Y",
              "plate_width": 2, "body_depth": .10, "materials": 2, "textures": 0,
              "identity_note": "Approximate native reconstruction informed by old prototype SVG and manually registered source-PNG landmarks; not an original vector master.",
              "surface_note": "Separate portable constant PBR materials; no procedural or generated normal/ORM/grain maps.",
              "blender": bpy.app.version_string}
    (OUT / "build-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    if not unchanged:
        raise RuntimeError("An existing source asset changed.")
    print("AURA_CONTROLLED", json.dumps(report))


if __name__ == "__main__":
    main()
