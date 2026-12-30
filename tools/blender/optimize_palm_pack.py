import bpy
import mathutils
import os

GLTF_IN = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_15\pack_extract\scene.gltf"
OUT_DIR = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\public\models\trees\palm_pack"
os.makedirs(OUT_DIR, exist_ok=True)

TARGET_HEIGHT = 6.8

def build_lod(ratio: float, out_name: str):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=GLTF_IN)

    # Select & join all 3 sub-meshes into a single palm mesh
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = "PalmTreePack"

    # Apply transforms cleanly
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Compute exact world bounds (Blender Z-up)
    mn = mathutils.Vector((1e9, 1e9, 1e9))
    mx = mathutils.Vector((-1e9, -1e9, -1e9))
    for v in obj.data.vertices:
        p = v.co
        mn.x = min(mn.x, p.x); mn.y = min(mn.y, p.y); mn.z = min(mn.z, p.z)
        mx.x = max(mx.x, p.x); mx.y = max(mx.y, p.y); mx.z = max(mx.z, p.z)

    # Shift trunk base center to origin (0,0,0) and scale cleanly to TARGET_HEIGHT
    cx = (mn.x + mx.x) * 0.5
    cy = (mn.y + mx.y) * 0.5
    z_min = mn.z
    height = max(0.001, mx.z - mn.z)
    scale_f = TARGET_HEIGHT / height

    # Better trunk-center alignment: measure average XY of bottom 6% of vertices (the actual root base!)
    base_pts = [v.co for v in obj.data.vertices if v.co.z <= z_min + height * 0.06]
    if base_pts:
        bx = sum(p.x for p in base_pts) / len(base_pts)
        by = sum(p.y for p in base_pts) / len(base_pts)
    else:
        bx, by = cx, cy

    for v in obj.data.vertices:
        v.co.x = (v.co.x - bx) * scale_f
        v.co.y = (v.co.y - by) * scale_f
        v.co.z = (v.co.z - z_min) * scale_f
    obj.data.update()

    # Decimate cleanly while preserving UVs and material silhouette
    mod = obj.modifiers.new(name="DecimateLOD", type='DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)

    # Downscale embedded textures from 2048x2048 to 1024x1024 for Intel Arc GPU smoothness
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
        export_jpeg_quality=85,
    )
    print(f"EXPORTED {out_name}: verts={len(obj.data.vertices)}, tris={len(obj.data.loop_triangles)}, size={os.path.getsize(out_path)} bytes")

build_lod(0.08, "palm_lod0.glb")
build_lod(0.025, "palm_lod1.glb")
