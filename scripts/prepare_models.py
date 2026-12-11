"""Run with Blender in background mode. Original models are opened read-only."""
import argparse
import math
import shutil
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'models'
FILES = {
    'mercedes': ('mercedes.blend', 'mercedes-e63s-w213.glb'),
    'bmw': ('2025_bmw_m4_competition.glb', 'bmw-m4-competition-g82.glb'),
    'ferrari': ('2020_ferrari_sf90_stradale.glb', 'ferrari-sf90-stradale.glb'),
}


def export_mercedes(path, output):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    bpy.ops.object.select_all(action='DESELECT')
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH' and obj.name.startswith('Meshes')]
    assert len(meshes) > 100, 'Unexpected source structure'
    assert all(im.packed_file for im in bpy.data.images if im.source == 'FILE'), 'Unpacked source texture'

    # This source shares "New Material" with a chassis mesh.
    # Split the visible paint meshes so the web configurator can target those only.
    paint = bpy.data.materials['New Material'].copy()
    paint.name = 'MV_BodyPaint'
    finish = next(node for node in paint.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    finish.inputs['Roughness'].default_value = 0.23
    finish.inputs['Metallic'].default_value = 0.25

    # The source "Glass" exports with a zero-alpha mask. Restore a light tint
    # on the cabin glazing only. Light covers keep their original materials.
    glazing = bpy.data.materials.new('MV_CabinGlass')
    glazing.use_nodes = True
    glazing.surface_render_method = 'BLENDED'
    shader = next(node for node in glazing.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (0.09, 0.13, 0.17, 1)
    shader.inputs['Alpha'].default_value = 0.37
    shader.inputs['Roughness'].default_value = 0.15
    for mesh in meshes:
        mesh.hide_set(False)
        mesh.hide_viewport = False
        mesh.select_set(True)
        if mesh.name.startswith('Meshespaint'):
            assert mesh.data.materials[0].name == 'New Material'
            mesh.data.materials[0] = paint
        if mesh.name.startswith(('Mesheswindows', 'Mesheswindscreen')):
            for index, material in enumerate(mesh.data.materials):
                if material and material.name == 'Glass':
                    mesh.data.materials[index] = glazing

    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format='GLB', use_selection=True,
        export_cameras=False, export_lights=False, export_animations=False,
        export_yup=True, export_image_format='AUTO',
    )


def inspect(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
    positions = [obj.matrix_world @ Vector(corner) for obj in meshes for corner in obj.bound_box]
    lo = Vector(tuple(min(pos[i] for pos in positions) for i in range(3)))
    hi = Vector(tuple(max(pos[i] for pos in positions) for i in range(3)))
    print('MODEL', path.name, 'dimensions', tuple(round(x, 3) for x in hi - lo), 'center', tuple(round(x, 3) for x in (lo + hi) / 2))
    print('ORIENTATION', [(obj.name, tuple(round(v, 3) for v in sum((obj.matrix_world @ Vector(c) for c in obj.bound_box), Vector()) / 8))
        for obj in meshes if any(k in obj.name.lower() for k in ('head', 'plate', 'bumper', 'bonnet', 'hood', 'tail', 'brake', 'caliper', 'engine'))][:50])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source-dir', type=Path, default=Path.home() / 'Desktop')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    OUT.mkdir(parents=True, exist_ok=True)
    for key, (original, filename) in FILES.items():
        source, target = args.source_dir / original, OUT / filename
        if key == 'mercedes':
            target = ROOT / '.tools' / 'source-models' / filename
            target.parent.mkdir(parents=True, exist_ok=True)
            export_mercedes(source, target)
        else:
            shutil.copyfile(source, target)
        inspect(target)


if __name__ == '__main__':
    main()
