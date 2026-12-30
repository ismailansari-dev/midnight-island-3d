import bpy
import mathutils
import os

PALM_IN = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_15\pack_extract\scene.gltf"
PALM_OUT = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\public\models\trees\palm_pack"

BUSH_IN = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_16\pack_extract\scene.gltf"
BUSH_OUT = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\public\models\plants\goldmound_spiraea"

os.makedirs(PALM_OUT, exist_ok=True)
os.makedirs(BUSH_OUT, exist_ok=True)


def bake_world_and_join(meshes):
    """Bake each mesh's exact matrix_world into vertex coords, clear parent, join cleanly."""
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
    if len(meshes) > 1:
        bpy.ops.object.join()
    return bpy.context.active_object


def ensure_upright_z(obj):
    """Verify trunk root vs canopy orientation along Z using vertex cross-section spans."""
    pts = [v.co for v in obj.data.vertices]
    spans = []
    for axis in range(3):
        vals = [p[axis] for p in pts]
        spans.append((min(vals), max(vals), max(vals) - min(vals)))
    print(f"  AXES SPANS: X={spans[0][2]:.3f}, Y={spans[1][2]:.3f}, Z={spans[2][2]:.3f}")
    # If Y is taller than Z by >10%, rotate +90 around X so Y -> Z
    if spans[1][2] > spans[2][2] * 1.1:
        rot = mathutils.Matrix.Rotation(1.57079632679, 4, 'X')
        obj.data.transform(rot)
        obj.data.update()
        pts = [v.co for v in obj.data.vertices]
        print("  ROTATED +90deg X so Y -> Z")

    # Check if canopy is at bottom Z (upside-down) vs top Z
    zmin = min(p.z for p in pts); zmax = max(p.z for p in pts)
    zh = max(0.001, zmax - zmin)
    lo = [p for p in pts if p.z <= zmin + zh * 0.14]
    hi = [p for p in pts if p.z >= zmax - zh * 0.14]
    lo_span = (max(p.x for p in lo) - min(p.x for p in lo)) + (max(p.y for p in lo) - min(p.y for p in lo)) if lo else 0
    hi_span = (max(p.x for p in hi) - min(p.x for p in hi)) + (max(p.y for p in hi) - min(p.y for p in hi)) if hi else 0
    print(f"  ROOT CHECK: lowSpan={lo_span:.3f} (n={len(lo)}) highSpan={hi_span:.3f} (n={len(hi)})")
    if lo_span > hi_span * 1.4:
        rot = mathutils.Matrix.Rotation(3.14159265359, 4, 'X')
        obj.data.transform(rot)
        obj.data.update()
        print("  FLIPPED 180deg X so trunk base is at Z_min!")


def ground_and_scale(obj, target_height: float):
    pts = [v.co for v in obj.data.vertices]
    zmin = min(p.z for p in pts); zmax = max(p.z for p in pts)
    h = max(0.001, zmax - zmin)
    scale_f = target_height / h

    base_pts = [p for p in pts if p.z <= zmin + h * 0.08]
    if base_pts:
        bx = sum(p.x for p in base_pts) / len(base_pts)
        by = sum(p.y for p in base_pts) / len(base_pts)
    else:
        bx = (min(p.x for p in pts) + max(p.x for p in pts)) * 0.5
        by = (min(p.y for p in pts) + max(p.y for p in pts)) * 0.5

    for v in obj.data.vertices:
        v.co.x = (v.co.x - bx) * scale_f
        v.co.y = (v.co.y - by) * scale_f
        v.co.z = (v.co.z - zmin) * scale_f
    obj.data.update()

    # Verify final bounds
    pts2 = [v.co for v in obj.data.vertices]
    mn = (min(p.x for p in pts2), min(p.y for p in pts2), min(p.z for p in pts2))
    mx = (max(p.x for p in pts2), max(p.y for p in pts2), max(p.z for p in pts2))
    print(f"  GROUNDED BBOX MIN=({mn[0]:.3f},{mn[1]:.3f},{mn[2]:.3f}) MAX=({mx[0]:.3f},{mx[1]:.3f},{mx[2]:.3f})")


def build_palm_lod(ratio: float, out_name: str):
    print(f"=== PALM {out_name} ===")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=PALM_IN)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    obj = bake_world_and_join(meshes)
    obj.name = "PalmTreePack"
    ensure_upright_z(obj)
    ground_and_scale(obj, 7.2)

    mod = obj.modifiers.new(name="DecimateLOD", type='DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)

    for img in bpy.data.images:
        if img.size[0] > 1024 or img.size[1] > 1024:
            img.scale(1024, 1024)
            img.pack()

    obj.data.calc_loop_triangles()
    out_path = os.path.join(PALM_OUT, out_name)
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
    print(f"  EXPORTED {out_name}: v={len(obj.data.vertices)}, t={len(obj.data.loop_triangles)}, bytes={os.path.getsize(out_path)}")


def build_bush_lod(ratio: float, out_name: str):
    print(f"=== BUSH {out_name} ===")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=BUSH_IN)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in meshes:
        mw = o.matrix_world.copy()
        o.data.transform(mw)
        o.parent = None
        o.matrix_world = mathutils.Matrix.Identity(4)
        o.data.update()

    # Compute combined bounds so all 3 material meshes share exact ground offset & scale!
    all_pts = [v.co for o in meshes for v in o.data.vertices]
    zmin = min(p.z for p in all_pts); zmax = max(p.z for p in all_pts)
    xmin = min(p.x for p in all_pts); xmax = max(p.x for p in all_pts)
    ymin = min(p.y for p in all_pts); ymax = max(p.y for p in all_pts)
    h = max(0.001, zmax - zmin)
    scale_f = 1.05 / h  # natural 1.05m tall garden bush matching cottages & characters!
    bx = (xmin + xmax) * 0.5
    by = (ymin + ymax) * 0.5
    print(f"  RAW BUSH SIZE=({xmax-xmin:.3f},{ymax-ymin:.3f},{h:.3f}) -> scale={scale_f:.3f}")

    total_v = total_t = 0
    for o in meshes:
        for v in o.data.vertices:
            v.co.x = (v.co.x - bx) * scale_f
            v.co.y = (v.co.y - by) * scale_f
            v.co.z = (v.co.z - zmin) * scale_f
        o.data.update()
        mod = o.modifiers.new(name="DecimateLOD", type='DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
        o.data.calc_loop_triangles()
        total_v += len(o.data.vertices)
        total_t += len(o.data.loop_triangles)

    # Cap large textures at 512px-1024px (preserve alpha on PNG leaves & flowers!)
    for img in bpy.data.images:
        w, ih = img.size[0], img.size[1]
        if w > 1024 or ih > 1024:
            nw = min(1024, max(64, int(w * (1024 / max(w, ih)))))
            nh = min(1024, max(64, int(ih * (1024 / max(w, ih)))))
            img.scale(nw, nh)
            img.pack()

    out_path = os.path.join(BUSH_OUT, out_name)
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
    print(f"  EXPORTED {out_name}: v={total_v}, t={total_t}, bytes={os.path.getsize(out_path)}")


build_palm_lod(0.08, "palm_lod0.glb")
build_palm_lod(0.025, "palm_lod1.glb")
build_bush_lod(0.075, "bush_lod0.glb")
build_bush_lod(0.025, "bush_lod1.glb")
