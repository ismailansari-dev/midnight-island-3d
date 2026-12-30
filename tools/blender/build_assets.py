"""
Original Blender 5.3 Procedural Asset Generator for Midnight Island 3D
Exports crisp, beveled, properly shaded GLB assets into public/models/:
  - clock_tower.glb  (Hero multi-tier beveled coastal Clock Tower)
  - cottage.glb      (Charming coastal wooden cottage with overhanging gable roof & porch)
  - palm_tree.glb    (Gracefully curving bark-ringed tropical palm w/ 11 V-folded drooping fronds)
  - sky_lantern.glb  (Ribbed glowing floating paper lantern)

Run headless:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python tools/blender/build_assets.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.78, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(name, size, loc, mat, bevel=0.0, rot=(0, 0, 0), segments=2):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segments
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, r1, r2, depth, verts, loc, mat, rot=(0, 0, 0), smooth=False):
    bpy.ops.mesh.primitive_cone_add(
        vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    obj.data.materials.append(mat)
    return obj


def add_uv_sphere(name, r, loc, mat, scale=(1, 1, 1), segs=18, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.materials.append(mat)
    return obj


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=False,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"[EXPORTED] {path} ({os.path.getsize(path) / 1024:.1f} KB)")


def build_clock_tower():
    reset_scene()
    stone_light = make_mat("TowerStone", (0.76, 0.72, 0.65), roughness=0.88)
    stone_step = make_mat("TowerStep", (0.58, 0.54, 0.49), roughness=0.90)
    teal = make_mat("TowerTeal", (0.04, 0.25, 0.28), roughness=0.60)
    teal_roof = make_mat("TowerRoof", (0.03, 0.28, 0.30), roughness=0.52)
    gold = make_mat("TowerGold", (0.80, 0.58, 0.16), roughness=0.32, metallic=0.65)
    walnut = make_mat("DoorWalnut", (0.20, 0.09, 0.04), roughness=0.72)
    walnut_dark = make_mat("DoorInset", (0.11, 0.05, 0.02), roughness=0.78)
    glass_glow = make_mat("WindowGlow", (1.0, 0.88, 0.62), roughness=0.25, emission=(1.0, 0.82, 0.45), emission_strength=2.2)

    # Note: Blender Z is up; GLTF export maps Z->Y
    # Stepped octagonal plinth
    add_cyl("Step1", 3.65, 3.35, 0.36, 8, (0, 0, 0.18), stone_step, rot=(0, 0, math.pi / 8))
    add_cyl("Step2", 2.88, 2.60, 0.30, 8, (0, 0, 0.50), stone_light, rot=(0, 0, math.pi / 8))
    add_box("TealPlinth", (3.85, 3.85, 0.36), (0, 0, 0.84), teal, bevel=0.04)
    add_box("GoldBaseTrim", (4.02, 4.02, 0.13), (0, 0, 1.07), gold, bevel=0.02)

    # Tapered stone shaft (45° rotated square frustum aligned with upper box)
    add_cyl("Shaft", 2.62, 2.15, 4.55, 4, (0, 0, 3.38), stone_light, rot=(0, 0, math.pi / 4))

    # Corner stone pilasters for rich silhouette depth
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(f"Pilaster_{sx}_{sy}", (0.26, 0.26, 4.45), (sx * 1.54, sy * 1.54, 3.36), stone_step, bevel=0.03)

    # Proud arched walnut front door (Blender -Y is Three.js +Z front!)
    dy = -1.78
    add_box("DoorFrameRect", (1.44, 0.26, 1.98), (0, dy, 2.10), stone_step, bevel=0.03)
    add_cyl("DoorFrameArch", 0.72, 0.72, 0.26, 24, (0, dy, 3.06), stone_step, rot=(math.pi / 2, 0, 0), smooth=True)
    add_box("DoorRect", (1.16, 0.28, 1.84), (0, dy - 0.04, 2.08), walnut, bevel=0.02)
    add_cyl("DoorArch", 0.58, 0.58, 0.28, 24, (0, dy - 0.04, 2.98), walnut, rot=(math.pi / 2, 0, 0), smooth=True)
    for px in (-0.28, 0.28):
        add_box(f"DoorPanel_{px}", (0.34, 0.06, 1.24), (px, dy - 0.17, 2.02), walnut_dark, bevel=0.01)
    add_uv_sphere("DoorKnob", 0.08, (0.36, dy - 0.21, 2.04), gold, segs=12, rings=10)

    # Glowing side arched windows with sills & cross mullions
    for sx in (-1, 1):
        wx = sx * 1.66
        add_box(f"WinFrame_{sx}", (0.22, 1.06, 1.42), (wx, 0, 3.35), stone_step, bevel=0.02)
        add_box(f"WinSill_{sx}", (0.34, 1.18, 0.12), (wx + sx * 0.04, 0, 2.62), stone_step, bevel=0.02)
        add_box(f"WinGlass_{sx}", (0.14, 0.84, 1.18), (wx + sx * 0.06, 0, 3.35), glass_glow)
        add_box(f"WinMullH_{sx}", (0.06, 0.88, 0.06), (wx + sx * 0.12, 0, 3.35), walnut)
        add_box(f"WinMullV_{sx}", (0.06, 0.06, 1.22), (wx + sx * 0.12, 0, 3.35), walnut)

    # Upper teal cornice band & gold dentil molding
    add_box("UpperTealBand", (4.16, 4.16, 0.54), (0, 0, 5.80), teal, bevel=0.04)
    add_box("UpperGoldCornice", (4.42, 4.42, 0.20), (0, 0, 6.16), gold, bevel=0.03)
    for d in (-1.6, -0.8, 0, 0.8, 1.6):
        for side in (-2.04, 2.04):
            add_box(f"CorbelX_{d}_{side}", (0.18, 0.18, 0.18), (d, side, 6.02), gold, bevel=0.02)
            add_box(f"CorbelY_{d}_{side}", (0.18, 0.18, 0.18), (side, d, 6.02), gold, bevel=0.02)

    # Upper square clock housing with beveled edges
    add_box("ClockBox", (3.76, 3.76, 3.68), (0, 0, 8.05), stone_light, bevel=0.06)

    # Recessed gold clock bezels on all 4 sides
    for idx in range(4):
        ang = idx * math.pi / 2
        cx = math.sin(ang) * 1.90
        cy = -math.cos(ang) * 1.90
        bpy.ops.mesh.primitive_torus_add(
            major_radius=1.46,
            minor_radius=0.11,
            major_segments=36,
            minor_segments=12,
            location=(cx, cy, 8.05),
            rotation=(math.pi / 2, 0, ang),
        )
        t = bpy.context.active_object
        t.name = f"ClockBezel_{idx}"
        for p in t.data.polygons:
            p.use_smooth = True
        t.data.materials.append(gold)

    # Roof cornice, open belfry pavilion, bell & pitched teal pyramid roof
    add_box("RoofCornice", (4.28, 4.28, 0.24), (0, 0, 9.98), gold, bevel=0.03)
    add_box("BelfryBase", (2.60, 2.60, 0.18), (0, 0, 10.16), stone_step, bevel=0.02)
    for sx in (-0.90, 0.90):
        for sy in (-0.90, 0.90):
            add_box(f"BelfryCol_{sx}_{sy}", (0.28, 0.28, 1.24), (sx, sy, 10.80), stone_light, bevel=0.03)
    add_cyl("Bell", 0.44, 0.14, 0.56, 20, (0, 0, 10.72), gold, smooth=True)
    add_cyl("RoofPyramid", 2.52, 0.12, 1.72, 4, (0, 0, 12.18), teal_roof, rot=(0, 0, math.pi / 4))
    add_box("RoofEave", (3.65, 3.65, 0.14), (0, 0, 11.42), teal, bevel=0.02)

    # Slender tall gold spire mast
    add_cyl("Spire", 0.10, 0.045, 7.6, 12, (0, 0, 16.5), gold, smooth=True)

    export_glb("clock_tower.glb")


def build_cottage():
    reset_scene()
    wall = make_mat("CottageWall", (0.82, 0.80, 0.76), roughness=0.86)
    trim = make_mat("CottageTrim", (0.90, 0.88, 0.83), roughness=0.75)
    roof = make_mat("CottageRoof", (0.14, 0.30, 0.38), roughness=0.58)
    wood_dark = make_mat("CottageWoodDark", (0.28, 0.18, 0.11), roughness=0.85)
    deck = make_mat("CottageDeck", (0.42, 0.29, 0.18), roughness=0.86)
    glass_glow = make_mat("CottageWindow", (1.0, 0.84, 0.52), roughness=0.22, emission=(1.0, 0.76, 0.38), emission_strength=3.0)
    brass = make_mat("CottageBrass", (0.80, 0.60, 0.22), roughness=0.35, metallic=0.6)
    flower_pink = make_mat("FlowerPink", (0.85, 0.36, 0.52), roughness=0.7)
    flower_gold = make_mat("FlowerGold", (0.95, 0.78, 0.32), roughness=0.7)

    # Raised wooden deck & entrance step
    add_box("Deck", (4.10, 4.30, 0.36), (0, -0.35, 0.18), deck, bevel=0.03)
    add_box("Step", (1.52, 0.52, 0.20), (-0.75, -2.55, 0.10), wood_dark, bevel=0.02)

    # Main cottage walls + subtle base skirt
    add_box("Body", (3.55, 2.95, 2.45), (0, 0.25, 1.56), wall, bevel=0.04)
    add_box("BaseSkirt", (3.62, 3.02, 0.20), (0, 0.25, 0.45), wood_dark, bevel=0.02)

    # Gable triangle loft
    mesh = bpy.data.meshes.new("GableMesh")
    obj = bpy.data.objects.new("Gable", mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    v1 = bm.verts.new((-1.76, -1.22, 2.75))
    v2 = bm.verts.new((1.76, -1.22, 2.75))
    v3 = bm.verts.new((0, -1.22, 4.08))
    v4 = bm.verts.new((-1.76, 1.72, 2.75))
    v5 = bm.verts.new((1.76, 1.72, 2.75))
    v6 = bm.verts.new((0, 1.72, 4.08))
    bm.faces.new((v1, v2, v3))
    bm.faces.new((v5, v4, v6))
    bm.faces.new((v1, v4, v6, v3))
    bm.faces.new((v2, v3, v6, v5))
    bm.faces.new((v1, v2, v5, v4))
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(wall)

    # Overhanging pitched gable roof slabs + ridge cap + porch posts
    add_box("RoofL", (2.68, 4.45, 0.18), (-1.08, -0.18, 3.38), roof, rot=(0, -0.64, 0), bevel=0.02)
    add_box("RoofR", (2.68, 4.45, 0.18), (1.08, -0.18, 3.38), roof, rot=(0, 0.64, 0), bevel=0.02)
    add_cyl("Ridge", 0.11, 0.11, 4.55, 10, (0, -0.18, 4.18), trim, rot=(math.pi / 2, 0, 0), smooth=True)

    # Porch posts & subtle railings
    for px in (-1.75, 1.75):
        add_cyl(f"PorchPost_{px}", 0.085, 0.095, 2.48, 12, (px, -2.05, 1.56), trim, smooth=True)
    add_box("RailR", (1.62, 0.08, 0.08), (0.94, -2.05, 1.05), trim, bevel=0.01)
    for rx in (0.35, 0.72, 1.08, 1.44):
        add_box(f"Baluster_{rx}", (0.06, 0.06, 0.72), (rx, -2.05, 0.70), trim)

    # Small brick-style chimney
    add_box("Chimney", (0.58, 0.58, 1.25), (1.05, 0.85, 3.92), wood_dark, bevel=0.03)
    add_box("ChimneyCap", (0.72, 0.72, 0.14), (1.05, 0.85, 4.58), trim, bevel=0.02)

    # Front door + frame + brass knob
    add_box("DoorFrame", (1.06, 0.12, 1.88), (-0.75, -1.24, 1.28), trim, bevel=0.02)
    add_box("DoorLeaf", (0.88, 0.10, 1.74), (-0.75, -1.27, 1.26), wood_dark, bevel=0.01)
    add_uv_sphere("DoorKnob", 0.055, (-0.42, -1.34, 1.22), brass, segs=10, rings=8)

    # Glowing recessed multi-pane window + flower box
    add_box("WinFrame", (1.28, 0.14, 1.12), (0.78, -1.24, 1.58), trim, bevel=0.02)
    add_box("WinPane", (1.08, 0.08, 0.92), (0.78, -1.27, 1.58), glass_glow)
    add_box("WinH", (1.10, 0.06, 0.06), (0.78, -1.32, 1.58), trim)
    add_box("WinV", (0.06, 0.06, 0.94), (0.78, -1.32, 1.58), trim)
    add_box("FlowerBox", (1.28, 0.30, 0.24), (0.78, -1.36, 0.98), deck, bevel=0.02)
    for idx, fx in enumerate((-0.34, -0.11, 0.12, 0.35)):
        add_uv_sphere(f"Flower_{idx}", 0.095, (0.78 + fx, -1.36, 1.16), flower_pink if idx % 2 == 0 else flower_gold, segs=8, rings=6)

    # Porch sconce
    add_uv_sphere("PorchLight", 0.13, (-1.42, -1.32, 1.98), glass_glow, segs=10, rings=8)

    export_glb("cottage.glb")


def build_palm_tree():
    reset_scene()
    bark_a = make_mat("PalmBarkA", (0.36, 0.22, 0.12), roughness=0.88)
    bark_b = make_mat("PalmBarkB", (0.28, 0.17, 0.09), roughness=0.90)
    coconut = make_mat("Coconut", (0.20, 0.12, 0.06), roughness=0.84)
    frond_a = make_mat("FrondBright", (0.26, 0.56, 0.22), roughness=0.66)
    frond_b = make_mat("FrondMid", (0.19, 0.45, 0.18), roughness=0.68)

    # Stylized stacked tapering bark-ring trunk segments matching AlwaysYou live close-up!
    segs = 9
    height = 5.95
    lean = 0.92
    for i in range(segs):
        t0 = i / segs
        t1 = (i + 1) / segs
        tm = (t0 + t1) * 0.5
        cx = lean * (tm ** 1.48)
        cz = height * tm
        seg_h = (height / segs) * 1.08
        r_bot = 0.34 * (1 - t0) + 0.15 * t0
        r_top = (0.34 * (1 - t1) + 0.15 * t1) * 0.92
        tilt = math.atan2(lean * 1.48 * (tm ** 0.48), height)
        bpy.ops.mesh.primitive_cone_add(
            vertices=9,
            radius1=r_bot,
            radius2=r_top,
            depth=seg_h,
            location=(cx, 0, cz),
            rotation=(0, tilt, 0),
        )
        seg = bpy.context.active_object
        seg.name = f"TrunkSeg_{i}"
        seg.data.materials.append(bark_a if i % 2 == 0 else bark_b)

    top = Vector((lean, 0, height))

    # Coconuts cluster tucked neatly under crown
    for ci in range(4):
        ca = ci * (math.pi / 2) + 0.35
        add_uv_sphere(
            f"Coconut_{ci}",
            0.18,
            (top.x + math.cos(ca) * 0.21, top.y + math.sin(ca) * 0.21, top.z - 0.15),
            coconut,
            segs=10,
            rings=8,
        )

    # 10 bold stylized lush tropical V-folded fronds matching live AlwaysYou!
    for fi in range(10):
        fmesh = bpy.data.meshes.new(f"Frond_{fi}")
        fobj = bpy.data.objects.new(f"Frond_{fi}", fmesh)
        bpy.context.collection.objects.link(fobj)
        bm = bmesh.new()

        length = 3.25 + (fi % 3) * 0.36
        tier = fi % 3
        lift = 0.96 if tier == 0 else (0.58 if tier == 1 else 0.26)
        droop = 0.95 if tier == 0 else (1.32 if tier == 1 else 1.65)

        fsegs = 10
        rows = []
        for s in range(fsegs + 1):
            t = s / fsegs
            x = t * length
            z = math.sin(t * math.pi * 0.85) * lift - (t ** 2.15) * droop
            w = math.sin((t ** 0.72) * math.pi) * 0.56 + (0.06 if t < 0.08 else 0)
            vdrop = w * 0.32
            vl = bm.verts.new((x, -w, z - vdrop))
            vc = bm.verts.new((x, 0.0, z + 0.06))
            vr = bm.verts.new((x, w, z - vdrop))
            rows.append((vl, vc, vr))
        for s in range(fsegs):
            a0, b0, c0 = rows[s]
            a1, b1, c1 = rows[s + 1]
            bm.faces.new((a0, a1, b1, b0))
            bm.faces.new((b0, b1, c1, c0))
        bm.to_mesh(fmesh)
        bm.free()
        fobj.location = top
        fobj.rotation_euler = Euler((0.05 * ((fi % 2) * 2 - 1), 0.0, (fi / 10.0) * math.pi * 2), "XYZ")
        fobj.data.materials.append(frond_a if fi % 2 == 0 else frond_b)

    export_glb("palm_tree.glb")


def build_sky_lantern():
    reset_scene()
    paper = make_mat(
        "LanternPaper",
        (1.0, 0.82, 0.45),
        roughness=0.55,
        emission=(1.0, 0.68, 0.25),
        emission_strength=3.6,
    )
    rim = make_mat("LanternBamboo", (0.35, 0.18, 0.08), roughness=0.8)

    mesh = bpy.data.meshes.new("LanternBody")
    obj = bpy.data.objects.new("LanternBody", mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    segs = 12
    profile = [(0.19, -0.34), (0.28, -0.10), (0.31, 0.16), (0.26, 0.34), (0.14, 0.40)]
    rings = []
    for r, z in profile:
        rings.append([bm.verts.new((math.cos(i / segs * math.pi * 2) * r, math.sin(i / segs * math.pi * 2) * r, z)) for i in range(segs)])
    for i in range(len(rings) - 1):
        for j in range(segs):
            jn = (j + 1) % segs
            bm.faces.new((rings[i][j], rings[i][jn], rings[i + 1][jn], rings[i + 1][j]))
    bm.to_mesh(mesh)
    bm.free()
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.materials.append(paper)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.19, minor_radius=0.022, location=(0, 0, -0.34))
    r = bpy.context.active_object
    r.name = "LanternRim"
    r.data.materials.append(rim)

    export_glb("sky_lantern.glb")


if __name__ == "__main__":
    build_clock_tower()
    build_cottage()
    build_palm_tree()
    build_sky_lantern()
    print("[DONE] All Blender 5.3 assets generated.")
