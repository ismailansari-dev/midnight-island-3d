import bpy
import mathutils
import os
import shutil

IN_GLTF = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_17\pack_extract\scene.gltf"
IN_LIC = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_17\pack_extract\license.txt"
OUT_DIR = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\public\models\landmarks\big-ben"
os.makedirs(OUT_DIR, exist_ok=True)
shutil.copy2(IN_LIC, os.path.join(OUT_DIR, "LICENSE.txt"))

TARGET_HEIGHT = 23.5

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
obj.name = "BigBenClockTower"

pts = [v.co for v in obj.data.vertices]
zmin = min(p.z for p in pts); zmax = max(p.z for p in pts)
h = max(0.001, zmax - zmin)

# Verify spire is at top Z (smaller span) vs wide base at bottom Z
lo = [p for p in pts if p.z <= zmin + h * 0.12]
hi = [p for p in pts if p.z >= zmax - h * 0.12]
lo_span = (max(p.x for p in lo) - min(p.x for p in lo)) + (max(p.y for p in lo) - min(p.y for p in lo))
hi_span = (max(p.x for p in hi) - min(p.x for p in hi)) + (max(p.y for p in hi) - min(p.y for p in hi))
print(f"ORIENT CHECK: lo_span={lo_span:.1f} hi_span={hi_span:.1f}")
if hi_span > lo_span:
    rot = mathutils.Matrix.Rotation(3.14159265359, 4, 'X')
    obj.data.transform(rot)
    obj.data.update()
    pts = [v.co for v in obj.data.vertices]
    zmin = min(p.z for p in pts); zmax = max(p.z for p in pts)
    print("FLIPPED 180deg X so base is at Z_min!")

scale_f = TARGET_HEIGHT / (zmax - zmin)
xmin = min(p.x for p in pts); xmax = max(p.x for p in pts)
ymin = min(p.y for p in pts); ymax = max(p.y for p in pts)
cx = (xmin + xmax) * 0.5
cy = (ymin + ymax) * 0.5

for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * scale_f
    v.co.y = (v.co.y - cy) * scale_f
    v.co.z = (v.co.z - zmin) * scale_f
obj.data.update()

# Measure final normalized dimensions & cross-section profile to place clock hands/disco ball cleanly
pts2 = [v.co for v in obj.data.vertices]
mn = (min(p.x for p in pts2), min(p.y for p in pts2), min(p.z for p in pts2))
mx = (max(p.x for p in pts2), max(p.y for p in pts2), max(p.z for p in pts2))
print(f"BIG_BEN GROUNDED MIN=({mn[0]:.3f},{mn[1]:.3f},{mn[2]:.3f}) MAX=({mx[0]:.3f},{mx[1]:.3f},{mx[2]:.3f})")
for frac in [0.1, 0.3, 0.5, 0.62, 0.72, 0.85, 0.96]:
    zz = frac * TARGET_HEIGHT
    sl = [p for p in pts2 if abs(p.z - zz) < 0.45]
    if sl:
        sx = max(p.x for p in sl) - min(p.x for p in sl)
        sy = max(p.y for p in sl) - min(p.y for p in sl)
        print(f"  H={zz:.2f}m ({int(frac*100)}%): spanX={sx:.2f}m spanY={sy:.2f}m")

obj.data.calc_loop_triangles()
out_path = os.path.join(OUT_DIR, "big_ben.glb")
bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
    export_texcoords=True,
    export_normals=True,
    export_materials='EXPORT',
    export_image_format='JPEG',
    export_jpeg_quality=90,
)
print(f"EXPORTED big_ben.glb: v={len(obj.data.vertices)}, t={len(obj.data.loop_triangles)}, bytes={os.path.getsize(out_path)}")
