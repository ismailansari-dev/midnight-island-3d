"""
Original Blender 5.3 Sculpted, Subdivided, Armature-Rigged & Animated Character Generator
Produces:
  - public/models/alex.glb (emerald hooded jacket, cream scarf, swept hair locks, rigged + Idle/Walk/Dance)
  - public/models/maya.glb (ribbed rose-pink knit beanie, wavy hair, burgundy scarf, camel coat, rigged + Idle/Walk/Dance)

Run headless:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python tools/blender/build_characters.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Euler, Vector

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.72, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def smooth_subdiv(obj, levels=1):
    for p in obj.data.polygons:
        p.use_smooth = True
    if levels > 0:
        m = obj.modifiers.new("Subsurf", "SUBSURF")
        m.levels = levels
        m.render_levels = levels
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=m.name)


def add_sphere(name, r, loc, mat, scale=(1, 1, 1), segs=24, rings=16, sub=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    smooth_subdiv(o, sub)
    o.data.materials.append(mat)
    return o


def add_capsule(name, r, depth, loc, mat, rot=(0, 0, 0), scale=(1, 1, 1), segs=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    m = o.modifiers.new("Bevel", "BEVEL")
    m.width = r * 0.45
    m.segments = 3
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)
    smooth_subdiv(o, 0)
    o.data.materials.append(mat)
    return o


def add_cone(name, r1, r2, depth, loc, mat, rot=(0, 0, 0), scale=(1, 1, 1), verts=10):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    smooth_subdiv(o, 1)
    o.data.materials.append(mat)
    return o


def add_torus(name, R, r, loc, mat, rot=(0, 0, 0), segM=24, segm=10, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=R, minor_radius=r, major_segments=segM, minor_segments=segm, location=loc, rotation=rot
    )
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    smooth_subdiv(o, 0)
    o.data.materials.append(mat)
    return o


def build_armature():
    arm_data = bpy.data.armatures.new("CharacterRig")
    arm_obj = bpy.data.objects.new("CharacterRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = eb[parent]
        return b

    # Blender Z-up, -Y forward (GLTF exports Y-up, +Z forward)
    bone("Hips", (0, 0, 0.44), (0, 0, 0.62))
    bone("Spine", (0, 0, 0.62), (0, 0, 1.02), "Hips")
    bone("Head", (0, 0, 1.04), (0, 0, 1.56), "Spine")
    bone("Arm.L", (-0.28, 0, 0.90), (-0.34, 0, 0.56), "Spine")
    bone("Arm.R", (0.28, 0, 0.90), (0.34, 0, 0.56), "Spine")
    bone("Leg.L", (-0.13, 0, 0.44), (-0.13, 0, 0.04), "Hips")
    bone("Leg.R", (0.13, 0, 0.44), (0.13, 0, 0.04), "Hips")

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def parent_to_bone(mesh_obj, arm_obj, bone_name):
    vg = mesh_obj.vertex_groups.new(name=bone_name)
    vg.add([v.index for v in mesh_obj.data.vertices], 1.0, "REPLACE")
    mod = mesh_obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    mesh_obj.parent = arm_obj


def make_action(arm_obj, name, frames, key_fn):
    act = bpy.data.actions.new(name=name)
    act.use_fake_user = True
    arm_obj.animation_data_create()
    arm_obj.animation_data.action = act
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)
    for f in frames:
        bpy.context.scene.frame_set(f)
        key_fn(arm_obj.pose.bones, f)
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="location", frame=f)
            pb.keyframe_insert(data_path="rotation_euler", frame=f)
    track = arm_obj.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, start=1, action=act)
    strip.name = name
    arm_obj.animation_data.action = None


def build_character(is_maya=False, filename="alex.glb"):
    reset_scene()
    arm = build_armature()

    skin = make_mat("Skin", (0.86, 0.64, 0.50), roughness=0.58)
    hair = make_mat("Hair", (0.14, 0.075, 0.05), roughness=0.78)
    hair_dark = make_mat("HairDark", (0.08, 0.04, 0.03), roughness=0.82)
    coat = make_mat("Coat", (0.64, 0.50, 0.40) if is_maya else (0.03, 0.25, 0.28), roughness=0.78)
    coat_dark = make_mat("CoatDark", (0.46, 0.34, 0.25) if is_maya else (0.02, 0.16, 0.18), roughness=0.82)
    scarf = make_mat("Scarf", (0.46, 0.08, 0.20) if is_maya else (0.80, 0.68, 0.52), roughness=0.92)
    pants = make_mat("Pants", (0.06, 0.08, 0.12), roughness=0.84)
    boot = make_mat("Boot", (0.24, 0.11, 0.055), roughness=0.62)
    sole = make_mat("Sole", (0.11, 0.055, 0.035), roughness=0.92)
    eye = make_mat("Eye", (0.03, 0.015, 0.012), roughness=0.10, metallic=0.12)
    eye_hi = make_mat("EyeHi", (1.0, 1.0, 1.0), roughness=0.08)
    blush = make_mat("Blush", (0.90, 0.42, 0.52), roughness=0.82)
    brass = make_mat("Brass", (0.84, 0.64, 0.22), roughness=0.30, metallic=0.70)
    beanie = make_mat("Beanie", (0.66, 0.20, 0.36), roughness=0.94)
    beanie_dark = make_mat("BeanieDark", (0.52, 0.14, 0.28), roughness=0.96)
    pom = make_mat("Pom", (0.76, 0.28, 0.44), roughness=0.98)
    sweater = make_mat("Sweater", (0.16, 0.10, 0.12), roughness=0.88)

    # ---- TORSO (Spine bone) ----
    torso = add_capsule("Torso", 0.27 if not is_maya else 0.30, 0.56, (0, 0, 0.72), coat, segs=22)
    parent_to_bone(torso, arm, "Spine")
    hem = add_torus("Hem", 0.27 if not is_maya else 0.31, 0.055, (0, 0, 0.47), coat)
    parent_to_bone(hem, arm, "Spine")
    sc = add_torus("ScarfRing", 0.21, 0.095, (0, 0, 0.99), scarf)
    parent_to_bone(sc, arm, "Spine")
    sc_tail = add_capsule("ScarfTail", 0.068, 0.34, (0.10, -0.22, 0.78), scarf, rot=(0.12, 0, 0.12), scale=(1.0, 0.65, 1.0))
    parent_to_bone(sc_tail, arm, "Spine")

    if is_maya:
        sw = add_capsule("SweaterFront", 0.10, 0.42, (0, -0.22, 0.68), sweater, scale=(0.9, 0.55, 1.0))
        parent_to_bone(sw, arm, "Spine")
        belt = add_torus("Belt", 0.285, 0.032, (0, 0, 0.65), coat_dark)
        parent_to_bone(belt, arm, "Spine")
        buckle = add_sphere("Buckle", 0.045, (0, -0.295, 0.65), brass, scale=(1.1, 0.4, 0.9), segs=12, rings=8)
        parent_to_bone(buckle, arm, "Spine")
    else:
        hood = add_sphere("Hood", 0.21, (0, 0.16, 0.94), coat_dark, scale=(1.18, 0.92, 0.85), sub=1)
        parent_to_bone(hood, arm, "Spine")
        pocket = add_capsule("Pocket", 0.11, 0.26, (0, -0.245, 0.56), coat_dark, rot=(0, math.pi / 2, 0), scale=(0.6, 0.45, 1.0))
        parent_to_bone(pocket, arm, "Spine")

    # ---- ARMS (Arm.L / Arm.R bones) ----
    for side, sgn in (("L", -1), ("R", 1)):
        slv = add_capsule(f"Sleeve_{side}", 0.085, 0.34, (sgn * 0.30, 0, 0.74), coat)
        parent_to_bone(slv, arm, f"Arm.{side}")
        cuff = add_torus(f"Cuff_{side}", 0.08, 0.025, (sgn * 0.30, 0, 0.60), coat_dark)
        parent_to_bone(cuff, arm, f"Arm.{side}")
        hand = add_sphere(f"Hand_{side}", 0.075, (sgn * 0.30, 0, 0.53), skin, segs=16, rings=12)
        parent_to_bone(hand, arm, f"Arm.{side}")

    # ---- LEGS & ROUNDED BOOTS (Leg.L / Leg.R bones) ----
    for side, sgn in (("L", -1), ("R", 1)):
        leg = add_capsule(f"Leg_{side}", 0.088, 0.34, (sgn * 0.13, 0, 0.28), pants)
        parent_to_bone(leg, arm, f"Leg.{side}")
        boot_m = add_capsule(f"Boot_{side}", 0.086, 0.20, (sgn * 0.13, -0.04, 0.09), boot, rot=(math.pi / 2, 0, 0), scale=(1.04, 0.9, 1.0))
        parent_to_bone(boot_m, arm, f"Leg.{side}")
        sole_m = add_capsule(f"Sole_{side}", 0.09, 0.22, (sgn * 0.13, -0.04, 0.028), sole, rot=(math.pi / 2, 0, 0), scale=(1.06, 0.30, 1.0))
        parent_to_bone(sole_m, arm, f"Leg.{side}")

    # ---- HEAD & FACE (Head bone) ----
    hz = 1.35
    head = add_sphere("Head", 0.365, (0, 0, hz), skin, segs=32, rings=22)
    parent_to_bone(head, arm, "Head")
    for sgn in (-1, 1):
        ear = add_sphere(f"Ear_{sgn}", 0.07, (sgn * 0.35, 0.02, hz - 0.02), skin, segs=12, rings=10)
        parent_to_bone(ear, arm, "Head")
        e = add_sphere(f"Eye_{sgn}", 0.068, (sgn * 0.13, -0.31, hz - 0.01), eye, scale=(1.02, 0.45, 1.24), segs=16, rings=12)
        parent_to_bone(e, arm, "Head")
        eh = add_sphere(f"EyeHi_{sgn}", 0.021, (sgn * 0.13 + 0.02, -0.34, hz + 0.02), eye_hi, segs=8, rings=6)
        parent_to_bone(eh, arm, "Head")
        bl = add_sphere(f"Blush_{sgn}", 0.056, (sgn * 0.22, -0.27, hz - 0.10), blush, scale=(1.2, 0.35, 0.7), segs=10, rings=8)
        parent_to_bone(bl, arm, "Head")
    nose = add_sphere("Nose", 0.026, (0, -0.36, hz - 0.065), skin, segs=10, rings=8)
    parent_to_bone(nose, arm, "Head")

    if is_maya:
        # Back hair & cascading S-wave locks
        hb = add_sphere("HairBack", 0.378, (0, 0.13, hz - 0.04), hair, segs=22, rings=16)
        parent_to_bone(hb, arm, "Head")
        for i, lx in enumerate((-0.22, -0.08, 0.08, 0.22)):
            lock = add_capsule(f"Wave_{i}", 0.108, 0.42, (lx, 0.22 - abs(lx) * 0.22, hz - 0.30), hair if i % 2 == 0 else hair_dark, rot=(0.14, 0, lx * 0.2))
            parent_to_bone(lock, arm, "Head")
        for sgn in (-1, 1):
            side_lock = add_capsule(f"SideLock_{sgn}", 0.09, 0.38, (sgn * 0.29, -0.06, hz - 0.22), hair, rot=(0.1, 0, sgn * -0.14))
            parent_to_bone(side_lock, arm, "Head")
        # Vertically ribbed dusty-rose knit beanie + cuff + fluffy pom-pom!
        cap = add_sphere("BeanieCap", 0.398, (0, 0.02, hz + 0.14), beanie, scale=(1.0, 1.0, 0.88), segs=24, rings=16)
        parent_to_bone(cap, arm, "Head")
        for ri in range(10):
            a = (ri / 10) * math.pi * 2
            rib = add_torus(f"Rib_{ri}", 0.392, 0.02, (0, 0.02, hz + 0.14), beanie_dark if ri % 2 == 0 else beanie, rot=(math.pi / 2, 0, a), segM=18, segm=6)
            parent_to_bone(rib, arm, "Head")
        cuff_b = add_torus("BeanieCuff", 0.368, 0.08, (0, 0.01, hz + 0.11), beanie_dark, rot=(0.12, 0, 0))
        parent_to_bone(cuff_b, arm, "Head")
        pom_m = add_sphere("PomPom", 0.145, (0, 0.05, hz + 0.54), pom, segs=18, rings=14)
        parent_to_bone(pom_m, arm, "Head")
    else:
        hb = add_sphere("HairBase", 0.386, (0, 0.05, hz + 0.08), hair, segs=22, rings=16)
        parent_to_bone(hb, arm, "Head")
        locks = [
            ((-0.24, -0.23, hz + 0.24), (0.55, 0.35, -0.55), (0.11, 0.08, 0.28)),
            ((-0.08, -0.29, hz + 0.28), (0.65, 0.12, -0.25), (0.11, 0.08, 0.26)),
            ((0.10, -0.28, hz + 0.27), (0.62, -0.15, 0.28), (0.11, 0.08, 0.28)),
            ((0.24, -0.22, hz + 0.22), (0.50, -0.35, 0.52), (0.10, 0.08, 0.26)),
            ((-0.31, -0.09, hz + 0.08), (0.15, 0.2, 0.32), (0.09, 0.11, 0.30)),
            ((0.31, -0.09, hz + 0.08), (0.15, -0.2, -0.32), (0.09, 0.11, 0.30)),
            ((-0.14, -0.06, hz + 0.40), (-0.35, 0.2, 0.55), (0.13, 0.12, 0.32)),
            ((0.14, -0.04, hz + 0.42), (-0.30, -0.25, -0.45), (0.13, 0.12, 0.32)),
            ((0.0, 0.08, hz + 0.44), (-0.75, 0, 0.12), (0.14, 0.12, 0.36)),
            ((-0.22, 0.25, hz + 0.20), (-0.55, 0.35, 0.25), (0.12, 0.12, 0.34)),
            ((0.22, 0.25, hz + 0.20), (-0.55, -0.35, -0.25), (0.12, 0.12, 0.34)),
        ]
        for i, (loc, rot, scl) in enumerate(locks):
            lk = add_cone(f"HairLock_{i}", 1.0, 0.08, 1.0, loc, hair_dark if i % 3 == 0 else hair, rot=rot, scale=scl, verts=8)
            parent_to_bone(lk, arm, "Head")

    # ---- EMBEDDED SKELETAL ANIMATIONS ----
    def idle_fn(pb, f):
        t = (f - 1) / 24.0 * math.pi * 2
        pb["Hips"].location = (0, 0, math.sin(t) * 0.015)
        pb["Head"].rotation_euler = (math.sin(t * 0.5) * 0.04, 0, math.sin(t * 0.5) * 0.06)
        pb["Arm.L"].rotation_euler = (0, math.sin(t) * 0.04, 0)
        pb["Arm.R"].rotation_euler = (0, -math.sin(t) * 0.04, 0)

    def walk_fn(pb, f):
        t = (f - 1) / 24.0 * math.pi * 2
        s = math.sin(t)
        pb["Hips"].location = (0, 0, abs(s) * 0.05)
        pb["Spine"].rotation_euler = (0.07, 0, 0)
        pb["Leg.L"].rotation_euler = (s * 0.52, 0, 0)
        pb["Leg.R"].rotation_euler = (-s * 0.52, 0, 0)
        pb["Arm.L"].rotation_euler = (-s * 0.45, 0, 0)
        pb["Arm.R"].rotation_euler = (s * 0.45, 0, 0)

    def dance_fn(pb, f):
        t = (f - 1) / 24.0 * math.pi * 2
        s = math.sin(t)
        pb["Hips"].location = (0, 0, abs(s) * 0.09)
        pb["Spine"].rotation_euler = (0, s * 0.14, 0)
        pb["Head"].rotation_euler = (0, 0, s * 0.18)
        pb["Arm.L"].rotation_euler = (-1.9 + s * 0.4, 0.35, 0)
        pb["Arm.R"].rotation_euler = (-1.9 - s * 0.4, -0.35, 0)
        pb["Leg.L"].rotation_euler = (s * 0.22, 0, 0)
        pb["Leg.R"].rotation_euler = (-s * 0.22, 0, 0)

    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 25
    make_action(arm, "Idle", [1, 7, 13, 19, 25], idle_fn)
    make_action(arm, "Walk", [1, 7, 13, 19, 25], walk_fn)
    make_action(arm, "Dance", [1, 7, 13, 19, 25], dance_fn)

    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_animations=True,
        export_nla_strips=True,
        export_materials="EXPORT",
    )
    print(f"[EXPORTED] {out_path} ({os.path.getsize(out_path) / 1024:.1f} KB)")


if __name__ == "__main__":
    build_character(is_maya=False, filename="alex.glb")
    build_character(is_maya=True, filename="maya.glb")
    print("[DONE] Sculpted rigged characters exported.")
