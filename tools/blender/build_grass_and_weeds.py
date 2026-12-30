import bpy
import mathutils
import os
import shutil

IN_GLTF = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_18\pack_extract\scene.gltf"
IN_LIC = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_18\pack_extract\license.txt"
OUT_DIR = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\public\models\plants\grass_and_weeds"
os.makedirs(OUT_DIR, exist_ok=True)
shutil.copy2(IN_LIC, os.path.join(OUT_DIR, "LICENSE.txt"))

def build_patch(ratio: float, out_name: str, target_span: float = 11.5, target_height: float = 0.62):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=IN_GLTF)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in meshes:
        mw = o.matrix_world.copy()
        o.data.transform(mw)
        o.parent = None
        o.matrix_world = mathutils.Matrix.Identity(4)
        o.data.update()

    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = "GrassAndWeedsPatch"

    pts = [v.co for v in obj.data.vertices]
    xmin = min(p.x for p in pts); xmax = max(p.x for p in pts)
    ymin = min(p.y for p in pts); ymax = max(p.y for p in pts)
    zmin = min(p.z for p in pts); zmax = max(p.z for p in pts)
    cx = (xmin + xmax) * 0.5
    cy = (ymin + ymax) * 0.5
    sx = target_span / max(0.001, xmax - xmin)
    sy = target_span / max(0.001, ymax - ymin)
    sz = target_height / max(0.001, zmax - zmin)

    for v in obj.data.vertices:
        v.co.x = (v.co.x - cx) * sx
        v.co.y = (v.co.y - cy) * sy
        v.co.z = (v.co.z - zmin) * sz
    obj.data.update()

    mod = obj.modifiers.new(name="DecimateLOD", type='DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)

    # Cap massive 2K PNGs (29.6 MB raw!) to 512px-1024px for Intel Arc GPU smoothness
    for img in bpy.data.images:
        if img.size[0] > 1024 or img.size[1] > 1024:
            img.scale(1024, 1024)
            img.pack()

    obj.data.calc_loop_triangles()
    out_path = os.path.join(OUT_DIR, out_name)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='JPEG',
        export_jpeg_quality=82,
    )
    print(f"EXPORTED {out_name}: v={len(obj.data.vertices)}, t={len(obj.data.loop_triangles)}, bytes={os.path.getsize(out_path)}")

build_patch(0.06, "grass_patch_lod0.glb")
build_patch(0.02, "grass_patch_lod1.glb")
