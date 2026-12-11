"""Render transparent catalogue photos from the prepared GLBs using Blender."""
from pathlib import Path
import math
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'previews'
OUT.mkdir(parents=True, exist_ok=True)

models = [
    ('mercedes-e63s-w213', 'mercedes-e63s', math.pi, 4.99),
    ('bmw-m4-competition-g82', 'bmw-m4', 0, 4.8),
    ('ferrari-sf90-stradale', 'ferrari-sf90', 0, 4.71),
]

def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()

def area(name, position, power, color, size, width):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy, data.color, data.shape = power, color, 'RECTANGLE'
    data.size, data.size_y = size, width
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    aim(obj, (0, 0, 0.6))

for glb, preview, yaw, length in models:
    if '--' in sys.argv and preview not in sys.argv[sys.argv.index('--') + 1:]:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    directory = ROOT / '.tools' / 'source-models' if preview == 'mercedes-e63s' else ROOT / 'public' / 'models'
    bpy.ops.import_scene.gltf(filepath=str(directory / (glb + '.glb')))
    if obj := bpy.data.objects.get('Icosphere'):
        bpy.data.objects.remove(obj, do_unlink=True)
    pivot = bpy.data.objects.new('Preview transform', None)
    bpy.context.collection.objects.link(pivot)
    for obj in list(bpy.context.scene.objects):
        if obj != pivot and obj.parent is None:
            obj.parent = pivot
    pivot.rotation_euler.z = -yaw
    bpy.context.view_layer.update()
    bounds = [obj.matrix_world @ Vector(corner) for obj in bpy.context.scene.objects if obj.type == 'MESH' for corner in obj.bound_box]
    lo = Vector(tuple(min(c[i] for c in bounds) for i in range(3)))
    hi = Vector(tuple(max(c[i] for c in bounds) for i in range(3)))
    scale = length / (hi.y - lo.y)
    pivot.scale = (scale,) * 3
    pivot.location = Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)) * scale

    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.world = bpy.data.worlds.new('Studio ambient')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.31, .35, .43, 1)
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .37
    bpy.ops.object.camera_add(location=(7.1, -5.15, 2.45))
    camera = bpy.context.object
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 6.05
    aim(camera, (0, 0, .74))
    scene.camera = camera

    area('Ceiling softbox', (0, -0.5, 5), 2600, (1, .95, .89), 8, 3.2)
    area('Front strip', (3, -5, 2.7), 1200, (1, .92, .8), 4, 1.8)
    area('Side strip', (4.5, .5, 1.6), 690, (.78, .87, 1), 6, 1.1)
    area('Rim', (-3, 3, 3.8), 2100, (.84, .91, 1), 4, 2)

    scene.render.resolution_x, scene.render.resolution_y = 1080, 470
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(OUT / (preview + '.png'))
    bpy.ops.render.render(write_still=True)
