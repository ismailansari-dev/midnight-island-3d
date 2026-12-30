"""
Iteration 28 — Optimize & export PodMicStarter.glb as the new Midnight Island Dancing Stage.
  - Removes stray empty `Icosphere` (80 tris, no material).
  - Preserves embedded `BoomSweep` animation clip intact!
  - Centers XY, grounds Z_min = 0.0, scales uniformly to 10.6 m wide
    (depth ~6.14 m, fluted walnut backdrop wall ~2.59 m tall, raised deck top ~0.32 m).
  - Downscales 24x 2048x2048 PBR maps to crisp 512px (1024px for walnut deck) JPEG
    so the GLB drops from 38.5 MB to ~3-5 MB for smooth Intel Arc rendering.
"""
import os
import bpy
import mathutils
from pathlib import Path

ROOT = Path(r"C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d")
SRC = ROOT / "docs" / "visual-qa" / "ITERATION_28" / "pack_extract" / "PodMicStarter.glb"
OUT_DIR = ROOT / "public" / "models" / "landmarks" / "podmic_stage"
OUT_GLB = OUT_DIR / "podmic_stage.glb"
OUT_DIR.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SRC))

# 1. Remove stray Icosphere
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name.lower().startswith('icosphere'):
        print("REMOVED_STRAY:", o.name)
        bpy.data.objects.remove(o, do_unlink=True)

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
all_min = mathutils.Vector((1e9, 1e9, 1e9))
all_max = mathutils.Vector((-1e9, -1e9, -1e9))
for o in meshes:
    for c in o.bound_box:
        v = o.matrix_world @ mathutils.Vector(c)
        for i in range(3):
            all_min[i] = min(all_min[i], v[i])
            all_max[i] = max(all_max[i], v[i])

sz = all_max - all_min
cx = (all_min.x + all_max.x) * 0.5
cy = (all_min.y + all_max.y) * 0.5
bz = all_min.z
scale = 10.6 / sz.x
print(f"STAGE_RAW_SIZE={tuple(round(x,3) for x in sz)} -> SCALE={scale:.4f}")

# Parent to a clean root empty so BoomSweep local keyframe animations stay 100% intact!
roots = [o for o in bpy.data.objects if o.parent is None]
stage_root = bpy.data.objects.new("PodMicStageRoot", None)
bpy.context.scene.collection.objects.link(stage_root)
for r in roots:
    r.parent = stage_root
stage_root.location = (-cx * scale, -cy * scale, -bz * scale)
stage_root.scale = (scale, scale, scale)
bpy.context.view_layer.update()

# Check exact final height of walnut deck slab vs backdrop
for o in meshes:
    if 'deskslab' in o.name.lower():
        zb = [(o.matrix_world @ mathutils.Vector(c)).z for c in o.bound_box]
        print(f"DECK_SLAB_Z=[{min(zb):.3f}, {max(zb):.3f}]")

# Downscale oversized 2048px textures to crisp web sizes
for img in bpy.data.images:
    w, h = img.size[0], img.size[1]
    if w == 0 or h == 0:
        continue
    name_l = img.name.lower()
    max_dim = 1024 if ('walnut' in name_l and 'basecolor' in name_l) else 512
    if max(w, h) > max_dim:
        s = max_dim / float(max(w, h))
        img.scale(max(64, int(round(w * s))), max(64, int(round(h * s))))

# Export GLB with animations preserved!
bpy.ops.export_scene.gltf(
    filepath=str(OUT_GLB),
    export_format='GLB',
    export_yup=True,
    export_animations=True,
    export_image_format='JPEG',
    export_image_quality=84,
)
print(f"EXPORTED: {OUT_GLB} ({os.path.getsize(OUT_GLB):,} bytes)")
print("ACTIONS:", [a.name for a in bpy.data.actions])
