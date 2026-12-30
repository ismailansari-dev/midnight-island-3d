import bpy
import mathutils
import os
import shutil

# ---- PART 1: Permanently clean giant blue billboard & stray planes from tiny_house.glb ----
HOUSE_GLB = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\public\models\houses\tiny_house\tiny_house.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=HOUSE_GLB)
for o in list(bpy.data.objects):
    if o.type == 'MESH':
        nm = o.name.lower()
        mats = ' '.join(m.name.lower() for m in o.data.materials if m)
        # Remove the giant 22×23m sky billboard (`Barrière`), `Web`, `Herbe`, `09 - Default`, `Hache`
        if any(k in nm or k in mats for k in ['barri', 'web', 'herbe', '09 - default', '09_-_default', 'hache', '15 - default', '15_-_default', 'souche']):
            print(f"HOUSE CLEANUP REMOVED: {o.name} mats={mats}")
            bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.export_scene.gltf(
    filepath=HOUSE_GLB,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
    export_texcoords=True,
    export_normals=True,
    export_materials='EXPORT',
    export_image_format='JPEG',
    export_jpeg_quality=82,
)
print(f"CLEANED tiny_house.glb: bytes={os.path.getsize(HOUSE_GLB)}")

# ---- PART 2: Build optimized grounded coffee_shop.glb ----
COFFEE_IN = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_23\pack_extract\scene.gltf"
COFFEE_LIC = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_23\pack_extract\license.txt"
COFFEE_OUT_DIR = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\public\models\shops\coffee_shop"
os.makedirs(COFFEE_OUT_DIR, exist_ok=True)
shutil.copy2(COFFEE_LIC, os.path.join(COFFEE_OUT_DIR, "LICENSE.txt"))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=COFFEE_IN)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    mw = o.matrix_world.copy()
    o.data.transform(mw)
    o.parent = None
    o.matrix_world = mathutils.Matrix.Identity(4)
    o.data.update()

# Compute bounds & ground to Y_min = 0 (Z_min = 0 in Blender)
all_pts = [v.co for o in meshes for v in o.data.vertices]
xmin = min(p.x for p in all_pts); xmax = max(p.x for p in all_pts)
ymin = min(p.y for p in all_pts); ymax = max(p.y for p in all_pts)
zmin = min(p.z for p in all_pts); zmax = max(p.z for p in all_pts)
cx = (xmin + xmax) * 0.5
cy = (ymin + ymax) * 0.5
scale_f = 1.15  # natural cozy village café (~7.1 × 7.1 × 4.5 m)

total_t = 0
for o in meshes:
    for v in o.data.vertices:
        v.co.x = (v.co.x - cx) * scale_f
        v.co.y = (v.co.y - cy) * scale_f
        v.co.z = (v.co.z - zmin) * scale_f
    o.data.update()
    o.data.calc_loop_triangles()
    t_cnt = len(o.data.loop_triangles)
    # Decimate ONLY ultra-dense subdivided chairs/text/ground-grass (> 3,500 tris)
    if t_cnt > 3500:
        ratio = 0.05 if t_cnt > 40000 else 0.12
        mod = o.modifiers.new(name="DecimateShop", type='DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
        o.data.calc_loop_triangles()
    total_t += len(o.data.loop_triangles)

out_path = os.path.join(COFFEE_OUT_DIR, "coffee_shop.glb")
bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
    export_texcoords=True,
    export_normals=True,
    export_materials='EXPORT',
    export_image_format='AUTO',
)
print(f"EXPORTED coffee_shop.glb: meshes={len(meshes)}, tris={total_t}, bytes={os.path.getsize(out_path)}")
