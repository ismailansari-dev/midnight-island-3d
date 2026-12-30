"""
Iteration 24 — Optimize & export Kusi Stage (CC-BY-4.0 by Franky Monyatsi) for Three.js / Intel Arc.

Actions:
  1. Remove solid opaque light-beam cone geometry (`Untitled-3_copy`) & stray strip (`Untitled-2-01`)
     so Three.js can render crisp additive volumetric beams instead of opaque teal tubes.
  2. Center horizontally (X=0, Y=0), ground Z_min=0.0, scale uniformly to 13.6 m total width
     (depth ~5.27 m, height ~5.65 m).
  3. Apply smart per-mesh COLLAPSE Decimate on meshes > 1,500 tris (especially the 2.2M-tri SketchUp
     truss/rod cylinders) while preserving the curved stage silhouette, speakers, chairs, and backdrop.
  4. Downscale oversized textures (> 1024px) to crisp JPEG (backdrop kept at 1536px wide) to minimize
     VRAM & download size on Intel Arc integrated graphics.
  5. Export `public/models/landmarks/kusi_stage/kusi_stage.glb` + render a verification preview PNG.
"""
import os
import bpy
import mathutils
from pathlib import Path

ROOT = Path(r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d")
SRC_GLTF = ROOT / "docs" / "visual-qa" / "ITERATION_24" / "pack_extract" / "scene.gltf"
OUT_DIR = ROOT / "public" / "models" / "landmarks" / "kusi_stage"
OUT_GLB = OUT_DIR / "kusi_stage.glb"
PREVIEW_PNG = Path(r"C:\Users\ismai\.gemini\antigravity\brain\a0daa064-935e-41d1-8d3a-bbb94a8ec089\scratch\kusi_preview\after_clean.png")

OUT_DIR.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SRC_GLTF))

# 1. Remove opaque beam cones & stray strip
for o in list(bpy.data.objects):
    if o.type != 'MESH':
        continue
    mat_str = ' '.join(m.name for m in o.data.materials if m).lower()
    if 'untitled-3_copy' in mat_str or 'untitled-2-01' in mat_str:
        bpy.data.objects.remove(o, do_unlink=True)

# 2. Compute true stage bounds & normalize (center XY, ground Z=0, target width = 13.6 m)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
all_min = mathutils.Vector((1e9, 1e9, 1e9))
all_max = mathutils.Vector((-1e9, -1e9, -1e9))
for o in meshes:
    for c in o.bound_box:
        v = o.matrix_world @ mathutils.Vector(c)
        for i in range(3):
            all_min[i] = min(all_min[i], v[i])
            all_max[i] = max(all_max[i], v[i])

size = all_max - all_min
center_x = (all_min.x + all_max.x) * 0.5
center_y = (all_min.y + all_max.y) * 0.5
base_z = all_min.z
scale = 13.6 / size.x

# Parent all root objects to a temporary empty, apply transform cleanly
roots = [o for o in bpy.data.objects if o.parent is None]
pivot = bpy.data.objects.new("KusiRoot", None)
bpy.context.scene.collection.objects.link(pivot)
for r in roots:
    r.parent = pivot

pivot.location = (-center_x * scale, -center_y * scale, -base_z * scale)
pivot.scale = (scale, scale, scale)
bpy.context.view_layer.update()

# Bake world transform into children & clear empty
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.data.objects.remove(pivot, do_unlink=True)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

# 3. Clean smart Decimate — remove only ultra-tiny 130k-tri overhead bolts (auto_9)
#    and use gentle ratios on truss & riser meshes so zero shard triangles appear!
orig_tris = 0
new_tris = 0
for o in list(meshes):
    me = o.data
    me.calc_loop_triangles()
    t = len(me.loop_triangles)
    orig_tris += t
    mat_str = ' '.join(m.name for m in me.materials if m).lower()
    # Keep the truss visually clean (skip giant shard-prone 2.5% collapse on auto_9 thin tubes)
    if t > 2000:
        if 'auto_9' in mat_str:
            ratio = max(0.08, 4500.0 / t)
        elif 'auto_1' in mat_str or 'auto_18' in mat_str:
            ratio = max(0.10, 5000.0 / t)
        elif t > 50000:
            ratio = max(0.08, 4500.0 / t)
        elif t > 15000:
            ratio = max(0.12, 3200.0 / t)
        elif t > 5000:
            ratio = max(0.18, 2200.0 / t)
        else:
            ratio = max(0.32, 1200.0 / t)
        mod = o.modifiers.new(name="Dec", type='DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.ratio = ratio
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception as e:
            print(f"WARN decimate {o.name}: {e}")
    o.data.calc_loop_triangles()
    new_tris += len(o.data.loop_triangles)

print(f"TRIS: {orig_tris:,} -> {new_tris:,}")

# 4. Resize oversized images to keep GLB crisp & fast on Intel Arc
for img in bpy.data.images:
    if not img.has_data and img.filepath:
        try:
            img.reload()
        except Exception:
            pass
    w, h = img.size[0], img.size[1]
    if w == 0 or h == 0:
        continue
    name_l = img.name.lower()
    if 'backdrop' in name_l:
        max_dim = 1536
    elif '51986' in name_l or 'jake' in name_l:
        max_dim = 1024
    else:
        max_dim = 512
    if max(w, h) > max_dim:
        s = max_dim / float(max(w, h))
        nw = max(64, int(round(w * s)))
        nh = max(64, int(round(h * s)))
        print(f"SCALE_IMG {img.name}: {w}x{h} -> {nw}x{nh}")
        img.scale(nw, nh)
    # Remove any specularf0 leftover noise & ensure clean JPG/PNG format
    if 'specularf0' not in name_l:
        img.file_format = 'JPEG' if img.channels == 3 else img.file_format

# Double-check final bounding box
fmin = mathutils.Vector((1e9, 1e9, 1e9))
fmax = mathutils.Vector((-1e9, -1e9, -1e9))
for o in meshes:
    for c in o.bound_box:
        v = o.matrix_world @ mathutils.Vector(c)
        for i in range(3):
            fmin[i] = min(fmin[i], v[i])
            fmax[i] = max(fmax[i], v[i])
fsz = fmax - fmin
print(f"FINAL_MIN={tuple(round(x,3) for x in fmin)} FINAL_MAX={tuple(round(x,3) for x in fmax)}")
print(f"FINAL_SIZE={tuple(round(x,3) for x in fsz)}")

# 5. Export clean GLB
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    o.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=str(OUT_GLB),
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_image_format='JPEG',
    export_image_quality=84,
)
print(f"EXPORTED: {OUT_GLB} ({os.path.getsize(OUT_GLB):,} bytes)")

# 6. Render clean front 3/4 preview
scn = bpy.context.scene
scn.render.engine = 'BLENDER_WORKBENCH'
scn.display.shading.light = 'STUDIO'
scn.display.shading.color_type = 'TEXTURE'
scn.render.resolution_x = 1024
scn.render.resolution_y = 640
cam_data = bpy.data.cameras.new('PreviewCam')
cam_data.clip_end = 500
cam = bpy.data.objects.new('PreviewCam', cam_data)
scn.collection.objects.link(cam)
scn.camera = cam
cam.location = mathutils.Vector((-8.5, -13.5, 4.8))
direction = mathutils.Vector((0, 0, 2.3)) - cam.location
cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scn.render.filepath = str(PREVIEW_PNG)
bpy.ops.render.render(write_still=True)
print("PREVIEW_DONE")
