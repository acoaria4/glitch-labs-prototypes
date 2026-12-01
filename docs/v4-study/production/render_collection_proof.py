"""Offline material collection proof only. Does not create a website."""
import argparse
from pathlib import Path
import sys
import bpy
from mathutils import Vector


def aim(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z', 'Y').to_euler()


def area(name, location, energy, size, color=(1, 1, 1), target=(0, 0, 0)):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy, data.shape, data.size, data.color = energy, 'DISK', size, color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    aim(obj, target)


def main():
    args = sys.argv[sys.argv.index('--')+1:]
    parser = argparse.ArgumentParser()
    parser.add_argument('models', type=Path)
    parser.add_argument('output', type=Path)
    opts = parser.parse_args(args)
    files = [opts.models / f'{name}-controlled-v1.glb' for name in ('expenses','aura','lumen')]
    for path in files:
        if not path.is_file():
            raise FileNotFoundError(path)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for index, path in enumerate(files):
        before = set(bpy.context.scene.objects)
        bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
        imported = set(bpy.context.scene.objects)-before
        # Shift only top-level import roots, preserving all local geometry/parenting.
        for obj in imported:
            if obj.parent not in imported:
                obj.location.y += (index-1)*2.65
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x, scene.render.resolution_y = 1800, 1060
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = -.35
    world = bpy.data.worlds.new('Charcoal studio')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (.12, .12, .14, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = .45
    scene.world = world
    bpy.context.view_layer.update()
    minimum_z = min((obj.matrix_world @ Vector(corner)).z
                    for obj in scene.objects if obj.type == 'MESH'
                    for corner in obj.bound_box)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,minimum_z-.006))
    floor = bpy.context.object
    floor.name = 'Matte studio surface'
    material = bpy.data.materials.new('Matte graphite ground')
    material.use_nodes = True
    bsdf = material.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (.0005, .0006, .0008, 1)
    bsdf.inputs['Roughness'].default_value = 1.0
    bsdf.inputs['Specular IOR Level'].default_value = 0.0
    floor.data.materials.append(material)
    area('Broad key', (5,-3,6), 1800, 6, (1,.94,.84))
    area('Cool fill', (3,4,2.3), 1100, 5, (.80,.87,1))
    area('Soft edge', (-2,1,4), 1200, 5, (1,.86,.68))
    area('Broad front reflection', (6,-2,-.7), 900, 4, (1,.94,.84))
    camera_data = bpy.data.cameras.new('Collection camera')
    camera_data.type = 'ORTHO'
    camera_data.ortho_scale = 9.8
    camera = bpy.data.objects.new('Collection camera', camera_data)
    bpy.context.collection.objects.link(camera)
    camera.location = (12, -.35, 2.4)
    aim(camera, (0,0,.15))
    scene.camera = camera
    opts.output.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(opts.output.resolve())
    bpy.ops.render.render(write_still=True)
    print('COLLECTION_PROOF', str(opts.output.resolve()))


if __name__ == '__main__':
    main()
