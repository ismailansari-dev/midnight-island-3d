import bpy
import mathutils
import os

IN_GLTF = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_21\pack_extract\scene.gltf"
OUT_DIR = r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\public\models\houses\tiny_house"
os.makedirs(OUT_DIR, exist_ok=True)

TARGET_HEIGHT = 6.2  # cozy storybook cottage height vs 1.6m characters & 23.5m Big Ben

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=IN_GLTF)

# Remove unwanted lights, cameras & stray floating test tree card if present
for o in list(bpy.data.objects):
    if o.type in ('LIGHT', 'CAMERA'):
        bpy.data.objects.remove(o, do_unlink=True)
    elif o.type == 'MESH' and 'base_tree' in o.name.lower():
        bpy.data.objects.remove(o, do_unlink=True)

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    mw = o.matrix_world.copy()
    o.data.transform(mw)
    o.parent = None
    o.matrix_world = mathutils.Matrix.Identity(4)
    o.data.update()

# Compute core house bounds (using dense core meshes >= 100 verts so tiny stray crumbs can't skew pivot!)
core_pts = []
for o in meshes:
    if len(o.data.vertices) >= 100 and 'herbe' not in o.name.lower():
        for v in o.data.vertices:
            core_pts.append(v.co)

# Remove any outlier vertices far (>8 units) from median center
xs = sorted(p.x for p in core_pts); ys = sorted(p.y for p in core_pts); zs = sorted(p.z for p in core_pts)
mx0, my0, mz0 = xs[len(xs)//2], ys[len(ys)//2], zs[len(zs)//2]
kept = [p for p in core_pts if abs(p.x - mx0) < 6.0 and abs(p.y - my0) < 6.0 and abs(p.z - mz0) < 7.0]
xmin = min(p.x for p in kept); xmax = max(p.x for p in kept)
ymin = min(p.y for p in kept); ymax = max(p.y for p in kept)
zmin = min(p.z for p in kept); zmax = max(p.z for p in kept)
h = max(0.001, zmax - zmin)
scale_f = TARGET_HEIGHT / h
cx = (xmin + xmax) * 0.5
cy = (ymin + ymax) * 0.5
print(f"CORE_SIZE=({xmax-xmin:.2f},{ymax-ymin:.2f},{h:.2f}) -> scale={scale_f:.3f}")

# Delete far-away stray mesh objects whose center lies outside core house footprint
for o in list(meshes):
    pts = [v.co for v in o.data.vertices]
    if not pts:
        bpy.data.objects.remove(o, do_unlink=True)
        continue
    ox = sum(p.x for p in pts) / len(pts)
    oy = sum(p.y for p in pts) / len(pts)
    if abs(ox - mx0) > 6.5 or abs(oy - my0) > 6.5:
        print(f"  REMOVED OUTLIER MESH: {o.name} center=({ox:.1f},{oy:.1f})")
        bpy.data.objects.remove(o, do_unlink=True)
        continue
    for v in o.data.vertices:
        v.co.x = (v.co.x - cx) * scale_f
        v.co.y = (v.co.y - cy) * scale_f
        v.co.z = (v.co.z - zmin) * scale_f
    o.data.update()

# Downscale all 21 giant PNG textures (87.4 MB raw!) to crisp 512x512 JPEG for Intel Arc smoothness
for img in bpy.data.images:
    if img.size[0] > 512 or img.size[1] > 512:
        img.scale(512, 512)
        img.pack()

meshes_final = [o for o in bpy.data.objects if o.type == 'MESH']
total_v = sum(len(o.data.vertices) for o in meshes_final)
total_t = 0
for o in meshes_final:
    o.data.calc_loop_triangles()
    total_t += len(o.data.loop_triangles)

out_path = os.path.join(OUT_DIR, "tiny_house.glb")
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
print(f"EXPORTED tiny_house.glb: meshes={len(meshes_final)}, v={total_v}, t={total_t}, bytes={os.path.getsize(out_path)}")
