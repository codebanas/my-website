"""Build the 192x192x48 px rounded device with lifted buttons, Torx screws, and perforated screen mesh."""

import math
from pathlib import Path
import bmesh
import bpy

# 100 px = 1.0 Blender meter -> 1.92m x 1.92m x 0.48m
PX = 0.01

BODY_WIDTH = 192 * PX
BODY_DEPTH = 192 * PX
BODY_HEIGHT = 48 * PX
BODY_CORNER_RADIUS = 14 * PX
BODY_EDGE_BEVEL = 3.5 * PX

# Screen pocket (left side)
SCREEN_W = 108 * PX
SCREEN_H = 154 * PX
SCREEN_X = -26 * PX
SCREEN_Y = 0 * PX
SCREEN_CORNER_RADIUS = 6 * PX
SCREEN_DEPTH = 6 * PX
SCREEN_LIP_BEVEL = 1.5 * PX

# Speaker vents (top-right, 3 horizontal slots)
VENT_X = 59 * PX
VENT_Y_LIST = (71 * PX, 60 * PX, 49 * PX)
VENT_W = 38 * PX
VENT_H = 5.5 * PX
VENT_DEPTH = 4.5 * PX
VENT_LIP_BEVEL = 1.0 * PX

# Perimeter parting crease wrapping around X-Z at Y = +25 px (between vents and square button)
CREASE_Y = 25 * PX
CREASE_WIDTH = 1.4 * PX
CREASE_DEPTH = 1.4 * PX
CREASE_SCREEN_GAP = 2.5 * PX

# Lifted square button (middle-right)
SQ_BTN_X = 59 * PX
SQ_BTN_Y = -12 * PX
SQ_BTN_SIZE = 32 * PX
SQ_BTN_CORNER_RADIUS = 4 * PX
SQ_BTN_GAP = 4.5 * PX
SQ_BTN_CAP_H = 11.0 * PX
SQ_BTN_BEVEL = 1.6 * PX
SQ_BTN_DIP_SIZE = 23 * PX
SQ_BTN_DIP_DEPTH = 3.0 * PX

# Lifted round button (bottom-right)
RD_BTN_X = 59 * PX
RD_BTN_Y = -58 * PX
RD_BTN_RADIUS = 17 * PX
RD_BTN_GAP = 4.5 * PX
RD_BTN_CAP_H = 11.0 * PX
RD_BTN_BEVEL = 1.6 * PX
RD_BTN_DIP_RADIUS = 12.5 * PX
RD_BTN_DIP_DEPTH = 3.0 * PX

# Futuristic Torx screws around corners (threading going in, head proud outside)
SCREW_OFFSET_XY = 85.5 * PX
SCREW_POSITIONS = (
    (-SCREW_OFFSET_XY, SCREW_OFFSET_XY),
    (SCREW_OFFSET_XY, SCREW_OFFSET_XY),
    (-SCREW_OFFSET_XY, -SCREW_OFFSET_XY),
    (SCREW_OFFSET_XY, -SCREW_OFFSET_XY),
)
SCREW_HEAD_RADIUS = 3.8 * PX
SCREW_HEAD_HEIGHT = 2.6 * PX
SCREW_THREAD_REVEAL = 1.8 * PX
SCREW_HOLE_RADIUS = 2.65 * PX
SCREW_HOLE_DEPTH = 6.0 * PX
SCREW_SHAFT_OUTER_R = 2.15 * PX
SCREW_SHAFT_INNER_R = 1.65 * PX
SCREW_SHAFT_LEN = 6.5 * PX


def clear_scene_meshes() -> None:
    for obj in list(bpy.data.objects):
        if obj.type == "MESH":
            mesh = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if mesh is not None and mesh.users == 0:
                bpy.data.meshes.remove(mesh)


def get_or_create_material(
    name: str,
    color: tuple[float, float, float, float],
    roughness: float,
    metallic: float = 0.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def mark_sharp_edges_and_smooth(mesh: bpy.types.Mesh, angle_deg: float = 35.0) -> None:
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.edges.ensure_lookup_table()
    threshold = math.radians(angle_deg)
    for face in bm.faces:
        face.smooth = True
    for edge in bm.edges:
        if len(edge.link_faces) == 2:
            angle = edge.calc_face_angle(0.0)
            edge.smooth = angle < threshold
        else:
            edge.smooth = False
    bm.to_mesh(mesh)
    bm.free()


def add_weighted_normal(obj: bpy.types.Object) -> None:
    mod = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
    mod.keep_sharp = True
    mod.weight = 50


def create_rounded_box_bmesh(
    width: float,
    depth: float,
    height: float,
    corner_radius: float,
    edge_bevel: float,
    corner_segments: int = 10,
    edge_segments: int = 5,
) -> bmesh.types.BMesh:
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(width, depth, height), verts=bm.verts)

    if corner_radius > 0.0:
        vertical_edges = [
            e
            for e in bm.edges
            if abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-5
            and abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-5
        ]
        bmesh.ops.bevel(
            bm,
            geom=vertical_edges,
            offset=corner_radius,
            offset_type="OFFSET",
            segments=corner_segments,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )

    if edge_bevel > 0.0:
        top_z = height * 0.5
        bot_z = -height * 0.5
        rim_edges = [
            e
            for e in bm.edges
            if (abs(e.verts[0].co.z - top_z) < 1e-5 and abs(e.verts[1].co.z - top_z) < 1e-5)
            or (abs(e.verts[0].co.z - bot_z) < 1e-5 and abs(e.verts[1].co.z - bot_z) < 1e-5)
        ]
        bmesh.ops.bevel(
            bm,
            geom=rim_edges,
            offset=edge_bevel,
            offset_type="OFFSET",
            segments=edge_segments,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def create_cutter_object(
    name: str,
    width: float,
    depth: float,
    cut_depth: float,
    corner_radius: float,
    lip_bevel: float,
    location_xy: tuple[float, float],
    material: bpy.types.Material | None = None,
) -> bpy.types.Object:
    top_pad = 0.04
    total_h = cut_depth + top_pad
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(width, depth, total_h), verts=bm.verts)

    if corner_radius > 0.0:
        vertical_edges = [
            e
            for e in bm.edges
            if abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-5
            and abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-5
        ]
        bmesh.ops.bevel(
            bm,
            geom=vertical_edges,
            offset=corner_radius,
            offset_type="OFFSET",
            segments=10,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )

    bot_z = -total_h * 0.5
    bot_edges = [
        e
        for e in bm.edges
        if abs(e.verts[0].co.z - bot_z) < 1e-5 and abs(e.verts[1].co.z - bot_z) < 1e-5
    ]
    bmesh.ops.bevel(
        bm,
        geom=bot_edges,
        offset=min(0.012, cut_depth * 0.25),
        offset_type="OFFSET",
        segments=3,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )

    if lip_bevel > 0.0:
        surface_local_z = total_h * 0.5 - top_pad
        lip_bot_z = surface_local_z - lip_bevel
        bmesh.ops.bisect_plane(
            bm,
            geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
            plane_co=(0.0, 0.0, lip_bot_z),
            plane_no=(0.0, 0.0, 1.0),
        )
        for v in bm.verts:
            if v.co.z > lip_bot_z + 1e-5:
                side_normals = [f.normal for f in v.link_faces if abs(f.normal.z) < 0.2]
                if side_normals:
                    avg_x = sum(n.x for n in side_normals)
                    avg_y = sum(n.y for n in side_normals)
                    mag = math.hypot(avg_x, avg_y)
                    if mag > 1e-5:
                        v.co.x += (avg_x / mag) * lip_bevel
                        v.co.y += (avg_y / mag) * lip_bevel

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    if material is not None:
        mesh.materials.append(material)

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    top_surface_z = BODY_HEIGHT * 0.5
    obj.location = (
        location_xy[0],
        location_xy[1],
        top_surface_z - cut_depth + total_h * 0.5,
    )
    return obj


def create_cylindrical_bore_cutter(
    name: str,
    radius: float,
    depth: float,
    lip_chamfer: float,
    location_xy: tuple[float, float],
) -> bpy.types.Object:
    top_pad = 0.03
    total_h = depth + top_pad
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=32,
        radius1=radius,
        radius2=radius,
        depth=total_h,
    )
    if lip_chamfer > 0.0:
        surface_local_z = total_h * 0.5 - top_pad
        lip_bot_z = surface_local_z - lip_chamfer
        bmesh.ops.bisect_plane(
            bm,
            geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
            plane_co=(0.0, 0.0, lip_bot_z),
            plane_no=(0.0, 0.0, 1.0),
        )
        for v in bm.verts:
            if v.co.z > lip_bot_z + 1e-5:
                r = math.hypot(v.co.x, v.co.y)
                if r > 1e-5:
                    scale = (r + lip_chamfer) / r
                    v.co.x *= scale
                    v.co.y *= scale

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    top_surface_z = BODY_HEIGHT * 0.5
    obj.location = (
        location_xy[0],
        location_xy[1],
        top_surface_z - depth + total_h * 0.5,
    )
    return obj


def create_crease_loop_cutter(name: str) -> bpy.types.Object:
    """Build a C-shaped crease cutter wrapping X-Z around the body and stopping short of the screen."""
    outer_pad = 1.0 * PX
    outer_w = BODY_WIDTH + 2.0 * outer_pad
    outer_h = BODY_HEIGHT + 2.0 * outer_pad

    # Outer XZ-rounded slab at Y = CREASE_Y
    outer_bm = bmesh.new()
    bmesh.ops.create_cube(outer_bm, size=1.0)
    bmesh.ops.scale(outer_bm, vec=(outer_w, CREASE_WIDTH, outer_h), verts=outer_bm.verts)
    bmesh.ops.recalc_face_normals(outer_bm, faces=outer_bm.faces)

    outer_mesh = bpy.data.meshes.new(f"{name}_OuterTmp")
    outer_bm.to_mesh(outer_mesh)
    outer_bm.free()
    outer_obj = bpy.data.objects.new(name, outer_mesh)
    bpy.context.scene.collection.objects.link(outer_obj)
    outer_obj.location = (0.0, CREASE_Y, 0.0)

    # Subtract inner core so only a uniform CREASE_DEPTH outer loop remains
    core_w = BODY_WIDTH - 2.0 * CREASE_DEPTH
    core_h = BODY_HEIGHT - 2.0 * CREASE_DEPTH
    core_bevel = max(0.5 * PX, BODY_EDGE_BEVEL - CREASE_DEPTH)
    core_bm = bmesh.new()
    bmesh.ops.create_cube(core_bm, size=1.0)
    bmesh.ops.scale(core_bm, vec=(core_w, CREASE_WIDTH * 3.0, core_h), verts=core_bm.verts)
    xz_edges = [
        e
        for e in core_bm.edges
        if abs(e.verts[0].co.y - e.verts[1].co.y) > 1e-5
    ]
    bmesh.ops.bevel(
        core_bm,
        geom=xz_edges,
        offset=core_bevel,
        offset_type="OFFSET",
        segments=5,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    bmesh.ops.recalc_face_normals(core_bm, faces=core_bm.faces)
    core_mesh = bpy.data.meshes.new(f"{name}_CoreTmp")
    core_bm.to_mesh(core_mesh)
    core_bm.free()
    core_obj = bpy.data.objects.new(f"{name}_CoreObj", core_mesh)
    bpy.context.scene.collection.objects.link(core_obj)
    core_obj.location = (0.0, CREASE_Y, 0.0)
    apply_boolean_difference(outer_obj, core_obj, remove_cutter=True)

    # Trim out the top-face span over the screen so the crease stops close to both screen edges
    screen_left_lip = SCREEN_X - SCREEN_W * 0.5 - SCREEN_LIP_BEVEL
    screen_right_lip = SCREEN_X + SCREEN_W * 0.5 + SCREEN_LIP_BEVEL
    trim_min_x = screen_left_lip - CREASE_SCREEN_GAP
    trim_max_x = screen_right_lip + CREASE_SCREEN_GAP
    trim_w = trim_max_x - trim_min_x
    trim_center_x = 0.5 * (trim_min_x + trim_max_x)
    trim_h = 8.0 * PX

    trim_bm = bmesh.new()
    bmesh.ops.create_cube(trim_bm, size=1.0)
    bmesh.ops.scale(trim_bm, vec=(trim_w, CREASE_WIDTH * 3.0, trim_h), verts=trim_bm.verts)
    bmesh.ops.recalc_face_normals(trim_bm, faces=trim_bm.faces)
    trim_mesh = bpy.data.meshes.new(f"{name}_TrimTmp")
    trim_bm.to_mesh(trim_mesh)
    trim_bm.free()
    trim_obj = bpy.data.objects.new(f"{name}_TrimObj", trim_mesh)
    bpy.context.scene.collection.objects.link(trim_obj)
    trim_obj.location = (trim_center_x, CREASE_Y, BODY_HEIGHT * 0.5)
    apply_boolean_difference(outer_obj, trim_obj, remove_cutter=True)

    return outer_obj


def apply_boolean_difference(
    target: bpy.types.Object,
    cutter: bpy.types.Object,
    remove_cutter: bool = True,
) -> None:
    mod = target.modifiers.new(name=f"Bool_{cutter.name}", type="BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.solver = "EXACT"
    mod.object = cutter

    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)

    if remove_cutter:
        mesh = cutter.data
        bpy.data.objects.remove(cutter, do_unlink=True)
        if mesh is not None and mesh.users == 0:
            bpy.data.meshes.remove(mesh)


def create_screen_backing(
    material: bpy.types.Material,
    parent: bpy.types.Object,
) -> bpy.types.Object:
    pane_w = SCREEN_W - 1.5 * PX
    pane_h = SCREEN_H - 1.5 * PX
    pane_t = 1.0 * PX

    bm = create_rounded_box_bmesh(
        width=pane_w,
        depth=pane_h,
        height=pane_t,
        corner_radius=max(1 * PX, SCREEN_CORNER_RADIUS - 1 * PX),
        edge_bevel=0.0,
        corner_segments=10,
        edge_segments=1,
    )
    mesh = bpy.data.meshes.new("Screen_Backing_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)
    mark_sharp_edges_and_smooth(mesh)

    obj = bpy.data.objects.new("Screen_Backing", mesh)
    bpy.context.scene.collection.objects.link(obj)
    pocket_floor_z = BODY_HEIGHT * 0.5 - SCREEN_DEPTH
    obj.location = (SCREEN_X, SCREEN_Y, pocket_floor_z + pane_t * 0.5)
    obj.parent = parent
    add_weighted_normal(obj)
    return obj


def create_perforated_screen_mesh(
    material: bpy.types.Material,
    parent: bpy.types.Object,
) -> bpy.types.Object:
    """Build a crisp black perforated grille plate inside the screen recess (no smiley)."""
    plate_w = SCREEN_W - 1.6 * PX
    plate_h = SCREEN_H - 1.6 * PX
    plate_t = 1.4 * PX
    cols = 22
    rows = 32
    pitch_x = plate_w / cols
    pitch_y = plate_h / rows
    hole_r = min(pitch_x, pitch_y) * 0.31

    bm = bmesh.new()
    z_top = plate_t * 0.5
    z_bot = -plate_t * 0.5
    # 8-sided circular hole inscribed inside a square cell:
    # outer 8 ring points on cell boundary match the 8 hole angles
    angles = [i * (math.pi / 4.0) + math.pi / 8.0 for i in range(8)]
    # Precompute outer boundary points on [-0.5, 0.5] square along each ray
    half_px = pitch_x * 0.5
    half_py = pitch_y * 0.5
    outer_offsets = []
    inner_offsets = []
    for a in angles:
        ca, sa = math.cos(a), math.sin(a)
        tx = half_px / abs(ca) if abs(ca) > 1e-6 else 1e9
        ty = half_py / abs(sa) if abs(sa) > 1e-6 else 1e9
        t_edge = min(tx, ty)
        outer_offsets.append((ca * t_edge, sa * t_edge))
        inner_offsets.append((ca * hole_r, sa * hole_r))

    start_x = -plate_w * 0.5 + half_px
    start_y = -plate_h * 0.5 + half_py

    for r in range(rows):
        cy = start_y + r * pitch_y
        for c in range(cols):
            cx = start_x + c * pitch_x
            top_out = [bm.verts.new((cx + ox, cy + oy, z_top)) for ox, oy in outer_offsets]
            top_in = [bm.verts.new((cx + ix, cy + iy, z_top)) for ix, iy in inner_offsets]
            bot_out = [bm.verts.new((cx + ox, cy + oy, z_bot)) for ox, oy in outer_offsets]
            bot_in = [bm.verts.new((cx + ix, cy + iy, z_bot)) for ix, iy in inner_offsets]

            for i in range(8):
                j = (i + 1) % 8
                # Top face ring
                bm.faces.new((top_out[i], top_out[j], top_in[j], top_in[i]))
                # Bottom face ring
                bm.faces.new((bot_in[i], bot_in[j], bot_out[j], bot_out[i]))
                # Inner hole wall
                bm.faces.new((top_in[i], top_in[j], bot_in[j], bot_in[i]))
                # Outer perimeter wall (internal walls removed on merge)
                if (
                    (c == 0 and i in (3, 4))
                    or (c == cols - 1 and i in (0, 7))
                    or (r == 0 and i in (5, 6))
                    or (r == rows - 1 and i in (1, 2))
                ):
                    bm.faces.new((bot_out[i], bot_out[j], top_out[j], top_out[i]))

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new("Screen_Mesh_Grid")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)

    # Trim outer corners cleanly to match the rounded screen recess
    obj = bpy.data.objects.new("Screen_Mesh", mesh)
    bpy.context.scene.collection.objects.link(obj)
    pocket_floor_z = BODY_HEIGHT * 0.5 - SCREEN_DEPTH
    obj.location = (SCREEN_X, SCREEN_Y, pocket_floor_z + 1.8 * PX + plate_t * 0.5)

    # Intersect with rounded screen boundary so outer corners match Screen_Cutter
    clip_bm = create_rounded_box_bmesh(
        width=plate_w,
        depth=plate_h,
        height=plate_t * 3.0,
        corner_radius=max(1 * PX, SCREEN_CORNER_RADIUS - 1 * PX),
        edge_bevel=0.0,
        corner_segments=10,
        edge_segments=1,
    )
    clip_mesh = bpy.data.meshes.new("Screen_Mesh_Clip")
    clip_bm.to_mesh(clip_mesh)
    clip_bm.free()
    clip_obj = bpy.data.objects.new("Screen_Mesh_Clip_Obj", clip_mesh)
    bpy.context.scene.collection.objects.link(clip_obj)
    clip_obj.location = obj.location

    mod = obj.modifiers.new(name="ClipRounded", type="BOOLEAN")
    mod.operation = "INTERSECT"
    mod.solver = "EXACT"
    mod.object = clip_obj
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(clip_obj, do_unlink=True)
    bpy.data.meshes.remove(clip_mesh)

    mark_sharp_edges_and_smooth(obj.data, angle_deg=35.0)
    obj.parent = parent
    add_weighted_normal(obj)
    return obj


def create_lifted_square_button(
    cap_mat: bpy.types.Material,
    stem_mat: bpy.types.Material,
    parent: bpy.types.Object,
) -> bpy.types.Object:
    # Raised tactile cap floating above the recorder body
    bm = create_rounded_box_bmesh(
        width=SQ_BTN_SIZE,
        depth=SQ_BTN_SIZE,
        height=SQ_BTN_CAP_H,
        corner_radius=SQ_BTN_CORNER_RADIUS,
        edge_bevel=SQ_BTN_BEVEL,
        corner_segments=8,
        edge_segments=4,
    )
    mesh = bpy.data.meshes.new("Button_Square_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(cap_mat)
    mark_sharp_edges_and_smooth(mesh)

    cap_obj = bpy.data.objects.new("Button_Square", mesh)
    bpy.context.scene.collection.objects.link(cap_obj)
    top_surface_z = BODY_HEIGHT * 0.5
    cap_obj.location = (
        SQ_BTN_X,
        SQ_BTN_Y,
        top_surface_z + SQ_BTN_GAP + SQ_BTN_CAP_H * 0.5,
    )
    cap_obj.parent = parent
    add_weighted_normal(cap_obj)

    # Recessed dark stem rising out of the body dip into the floating cap
    stem_h = SQ_BTN_DIP_DEPTH + SQ_BTN_GAP + 1.5 * PX
    stem_bm = create_rounded_box_bmesh(
        width=SQ_BTN_SIZE * 0.45,
        depth=SQ_BTN_SIZE * 0.45,
        height=stem_h,
        corner_radius=2.0 * PX,
        edge_bevel=0.0,
        corner_segments=6,
        edge_segments=1,
    )
    stem_mesh = bpy.data.meshes.new("Button_Square_Stem_Mesh")
    stem_bm.to_mesh(stem_mesh)
    stem_bm.free()
    stem_mesh.materials.append(stem_mat)
    mark_sharp_edges_and_smooth(stem_mesh)

    stem_obj = bpy.data.objects.new("Button_Square_Stem", stem_mesh)
    bpy.context.scene.collection.objects.link(stem_obj)
    stem_world_z = (top_surface_z - SQ_BTN_DIP_DEPTH) + stem_h * 0.5
    stem_obj.parent = cap_obj
    stem_obj.location = (0.0, 0.0, stem_world_z - cap_obj.location.z)
    return cap_obj


def create_lifted_round_button(
    cap_mat: bpy.types.Material,
    stem_mat: bpy.types.Material,
    parent: bpy.types.Object,
) -> bpy.types.Object:
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=48,
        radius1=RD_BTN_RADIUS,
        radius2=RD_BTN_RADIUS,
        depth=RD_BTN_CAP_H,
    )
    top_z = RD_BTN_CAP_H * 0.5
    bot_z = -RD_BTN_CAP_H * 0.5
    rim_edges = [
        e
        for e in bm.edges
        if (abs(e.verts[0].co.z - top_z) < 1e-5 and abs(e.verts[1].co.z - top_z) < 1e-5)
        or (abs(e.verts[0].co.z - bot_z) < 1e-5 and abs(e.verts[1].co.z - bot_z) < 1e-5)
    ]
    bmesh.ops.bevel(
        bm,
        geom=rim_edges,
        offset=RD_BTN_BEVEL,
        offset_type="OFFSET",
        segments=4,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new("Button_Round_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(cap_mat)
    mark_sharp_edges_and_smooth(mesh)

    cap_obj = bpy.data.objects.new("Button_Round", mesh)
    bpy.context.scene.collection.objects.link(cap_obj)
    top_surface_z = BODY_HEIGHT * 0.5
    cap_obj.location = (
        RD_BTN_X,
        RD_BTN_Y,
        top_surface_z + RD_BTN_GAP + RD_BTN_CAP_H * 0.5,
    )
    cap_obj.parent = parent
    add_weighted_normal(cap_obj)

    # Narrow dark stem rising out of the body dip into the floating cap
    stem_h = RD_BTN_DIP_DEPTH + RD_BTN_GAP + 1.5 * PX
    stem_bm = bmesh.new()
    bmesh.ops.create_cone(
        stem_bm,
        cap_ends=True,
        cap_tris=False,
        segments=32,
        radius1=RD_BTN_RADIUS * 0.45,
        radius2=RD_BTN_RADIUS * 0.45,
        depth=stem_h,
    )
    bmesh.ops.recalc_face_normals(stem_bm, faces=stem_bm.faces)
    stem_mesh = bpy.data.meshes.new("Button_Round_Stem_Mesh")
    stem_bm.to_mesh(stem_mesh)
    stem_bm.free()
    stem_mesh.materials.append(stem_mat)
    mark_sharp_edges_and_smooth(stem_mesh)

    stem_obj = bpy.data.objects.new("Button_Round_Stem", stem_mesh)
    bpy.context.scene.collection.objects.link(stem_obj)
    stem_world_z = (top_surface_z - RD_BTN_DIP_DEPTH) + stem_h * 0.5
    stem_obj.parent = cap_obj
    stem_obj.location = (0.0, 0.0, stem_world_z - cap_obj.location.z)
    return cap_obj


def build_torx_screw_mesh(name: str, material: bpy.types.Material) -> bpy.types.Mesh:
    """Build a polished cylindrical Torx-socket screw head with a threaded shaft."""
    # 1. Head cylinder + subtle top/bottom chamfer
    head_bm = bmesh.new()
    bmesh.ops.create_cone(
        head_bm,
        cap_ends=True,
        cap_tris=False,
        segments=48,
        radius1=SCREW_HEAD_RADIUS,
        radius2=SCREW_HEAD_RADIUS,
        depth=SCREW_HEAD_HEIGHT,
    )
    top_z = SCREW_HEAD_HEIGHT * 0.5
    bot_z = -SCREW_HEAD_HEIGHT * 0.5
    rim_edges = [
        e
        for e in head_bm.edges
        if (abs(e.verts[0].co.z - top_z) < 1e-5 and abs(e.verts[1].co.z - top_z) < 1e-5)
        or (abs(e.verts[0].co.z - bot_z) < 1e-5 and abs(e.verts[1].co.z - bot_z) < 1e-5)
    ]
    bmesh.ops.bevel(
        head_bm,
        geom=rim_edges,
        offset=0.28 * PX,
        offset_type="OFFSET",
        segments=2,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    bmesh.ops.recalc_face_normals(head_bm, faces=head_bm.faces)
    head_mesh = bpy.data.meshes.new(f"{name}_HeadTmp")
    head_bm.to_mesh(head_mesh)
    head_bm.free()
    head_mesh.materials.append(material)

    head_obj = bpy.data.objects.new(f"{name}_HeadObj", head_mesh)
    bpy.context.scene.collection.objects.link(head_obj)

    # 2. Carve 6-lobe Torx star socket out of the top face
    star_bm = bmesh.new()
    star_segs = 72
    r_mid = SCREW_HEAD_RADIUS * 0.44
    r_amp = SCREW_HEAD_RADIUS * 0.13
    star_depth = SCREW_HEAD_HEIGHT * 0.58
    star_top = top_z + 0.01
    star_bot = top_z - star_depth

    top_ring = []
    bot_ring = []
    for i in range(star_segs):
        theta = (2.0 * math.pi * i) / star_segs
        r = r_mid + r_amp * math.cos(6.0 * theta)
        x = r * math.cos(theta)
        y = r * math.sin(theta)
        top_ring.append(star_bm.verts.new((x, y, star_top)))
        bot_ring.append(star_bm.verts.new((x, y, star_bot)))
    star_bm.faces.new(top_ring)
    star_bm.faces.new(list(reversed(bot_ring)))
    for i in range(star_segs):
        j = (i + 1) % star_segs
        star_bm.faces.new((bot_ring[i], bot_ring[j], top_ring[j], top_ring[i]))
    bmesh.ops.recalc_face_normals(star_bm, faces=star_bm.faces)

    star_mesh = bpy.data.meshes.new(f"{name}_StarTmp")
    star_bm.to_mesh(star_mesh)
    star_bm.free()
    star_obj = bpy.data.objects.new(f"{name}_StarObj", star_mesh)
    bpy.context.scene.collection.objects.link(star_obj)

    apply_boolean_difference(head_obj, star_obj, remove_cutter=True)

    # 3. Append threaded shaft extending downward (-Z) from the underside of the head
    final_bm = bmesh.new()
    final_bm.from_mesh(head_obj.data)
    bpy.data.objects.remove(head_obj, do_unlink=True)
    bpy.data.meshes.remove(head_mesh)

    pitch = 0.95 * PX
    num_threads = int(SCREW_SHAFT_LEN / pitch)
    seg_count = 32
    z_cursor = -SCREW_HEAD_HEIGHT * 0.5 + 0.1 * PX

    # Profile radii from top to bottom: alternating root and crest rings
    profile_rings: list[tuple[float, float]] = [(z_cursor, SCREW_SHAFT_INNER_R)]
    for t in range(num_threads):
        z0 = z_cursor - t * pitch
        profile_rings.append((z0 - pitch * 0.25, SCREW_SHAFT_INNER_R))
        profile_rings.append((z0 - pitch * 0.50, SCREW_SHAFT_OUTER_R))
        profile_rings.append((z0 - pitch * 0.75, SCREW_SHAFT_INNER_R))
    z_end = z_cursor - num_threads * pitch - 0.5 * PX
    profile_rings.append((z_end, SCREW_SHAFT_INNER_R * 0.85))

    ring_verts: list[list[bmesh.types.BMVert]] = []
    for z_val, r_val in profile_rings:
        verts = []
        for s in range(seg_count):
            ang = (2.0 * math.pi * s) / seg_count
            verts.append(final_bm.verts.new((r_val * math.cos(ang), r_val * math.sin(ang), z_val)))
        ring_verts.append(verts)

    for r_idx in range(len(ring_verts) - 1):
        upper = ring_verts[r_idx]
        lower = ring_verts[r_idx + 1]
        for s in range(seg_count):
            sn = (s + 1) % seg_count
            final_bm.faces.new((upper[s], lower[s], lower[sn], upper[sn]))
    final_bm.faces.new(list(reversed(ring_verts[-1])))

    bmesh.ops.recalc_face_normals(final_bm, faces=final_bm.faces)
    out_mesh = bpy.data.meshes.new(name)
    final_bm.to_mesh(out_mesh)
    final_bm.free()
    out_mesh.materials.append(material)
    mark_sharp_edges_and_smooth(out_mesh, angle_deg=42.0)
    return out_mesh


def create_corner_screws(
    screw_mat: bpy.types.Material,
    parent: bpy.types.Object,
) -> list[bpy.types.Object]:
    screw_mesh = build_torx_screw_mesh("Torx_Screw_Mesh", screw_mat)
    top_surface_z = BODY_HEIGHT * 0.5
    head_center_z = top_surface_z + SCREW_THREAD_REVEAL + SCREW_HEAD_HEIGHT * 0.5

    screws = []
    for idx, (sx, sy) in enumerate(SCREW_POSITIONS, start=1):
        obj = bpy.data.objects.new(f"Screw_{idx}", screw_mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = (sx, sy, head_center_z)
        obj.rotation_euler = (0.0, 0.0, idx * 0.45)
        obj.parent = parent
        add_weighted_normal(obj)
        screws.append(obj)
    return screws


def main() -> None:
    clear_scene_meshes()

    body_mat = get_or_create_material("Body_Mat", (0.76, 0.77, 0.80, 1.0), roughness=0.42)
    screen_back_mat = get_or_create_material("Screen_Back_Mat", (0.008, 0.009, 0.012, 1.0), roughness=0.80)
    screen_mesh_mat = get_or_create_material("Screen_Mesh_Mat", (0.025, 0.027, 0.032, 1.0), roughness=0.40)
    vent_mat = get_or_create_material("Vent_Mat", (0.09, 0.095, 0.11, 1.0), roughness=0.75)
    button_mat = get_or_create_material("Button_Mat", (0.88, 0.89, 0.92, 1.0), roughness=0.35)
    stem_mat = get_or_create_material("Stem_Mat", (0.14, 0.145, 0.16, 1.0), roughness=0.55)
    screw_mat = get_or_create_material(
        "Screw_Chrome_Mat", (0.92, 0.93, 0.95, 1.0), roughness=0.10, metallic=1.0
    )

    body_bm = create_rounded_box_bmesh(
        width=BODY_WIDTH,
        depth=BODY_DEPTH,
        height=BODY_HEIGHT,
        corner_radius=BODY_CORNER_RADIUS,
        edge_bevel=BODY_EDGE_BEVEL,
        corner_segments=12,
        edge_segments=5,
    )
    body_mesh = bpy.data.meshes.new("Device_Body_Mesh")
    body_bm.to_mesh(body_mesh)
    body_bm.free()
    body_mesh.materials.append(body_mat)
    body_mesh.materials.append(vent_mat)

    body_obj = bpy.data.objects.new("Device_Body", body_mesh)
    bpy.context.scene.collection.objects.link(body_obj)
    body_obj.location = (0.0, 0.0, 0.0)

    # Cut recessed screen pocket
    screen_cutter = create_cutter_object(
        name="Screen_Cutter",
        width=SCREEN_W,
        depth=SCREEN_H,
        cut_depth=SCREEN_DEPTH,
        corner_radius=SCREEN_CORNER_RADIUS,
        lip_bevel=SCREEN_LIP_BEVEL,
        location_xy=(SCREEN_X, SCREEN_Y),
        material=body_mat,
    )
    apply_boolean_difference(body_obj, screen_cutter)

    # Cut 3 recessed pill speaker vents
    for idx, vent_y in enumerate(VENT_Y_LIST, start=1):
        vent_cutter = create_cutter_object(
            name=f"Vent_Cutter_{idx}",
            width=VENT_W,
            depth=VENT_H,
            cut_depth=VENT_DEPTH,
            corner_radius=VENT_H * 0.49,
            lip_bevel=VENT_LIP_BEVEL,
            location_xy=(VENT_X, vent_y),
            material=vent_mat,
        )
        apply_boolean_difference(body_obj, vent_cutter)

    # Cut 4 neat chamfered screw bores at the corners
    for idx, (sx, sy) in enumerate(SCREW_POSITIONS, start=1):
        bore_cutter = create_cylindrical_bore_cutter(
            name=f"Screw_Bore_{idx}",
            radius=SCREW_HOLE_RADIUS,
            depth=SCREW_HOLE_DEPTH,
            lip_chamfer=0.55 * PX,
            location_xy=(sx, sy),
        )
        apply_boolean_difference(body_obj, bore_cutter)

    # Cut molded dips in the body beneath the square and round button stems
    sq_dip_cutter = create_cutter_object(
        name="Button_Square_Dip_Cutter",
        width=SQ_BTN_DIP_SIZE,
        depth=SQ_BTN_DIP_SIZE,
        cut_depth=SQ_BTN_DIP_DEPTH,
        corner_radius=SQ_BTN_CORNER_RADIUS * 0.85,
        lip_bevel=1.2 * PX,
        location_xy=(SQ_BTN_X, SQ_BTN_Y),
        material=body_mat,
    )
    apply_boolean_difference(body_obj, sq_dip_cutter)

    rd_dip_cutter = create_cylindrical_bore_cutter(
        name="Button_Round_Dip_Cutter",
        radius=RD_BTN_DIP_RADIUS,
        depth=RD_BTN_DIP_DEPTH,
        lip_chamfer=1.2 * PX,
        location_xy=(RD_BTN_X, RD_BTN_Y),
    )
    apply_boolean_difference(body_obj, rd_dip_cutter)

    # Cut perimeter parting crease wrapping around X-Z near the screen
    crease_cutter = create_crease_loop_cutter("Perimeter_Crease_Cutter")
    apply_boolean_difference(body_obj, crease_cutter)

    # Assign dark charcoal material to speaker vent interiors and screw bore interiors
    top_z = BODY_HEIGHT * 0.5
    vent_min_x = VENT_X - VENT_W * 0.5 - 0.5 * PX
    vent_max_x = VENT_X + VENT_W * 0.5 + 0.5 * PX
    vent_min_y = min(VENT_Y_LIST) - VENT_H * 0.5 - 0.5 * PX
    vent_max_y = max(VENT_Y_LIST) + VENT_H * 0.5 + 0.5 * PX

    for poly in body_obj.data.polygons:
        c = poly.center
        in_vent = (
            vent_min_x <= c.x <= vent_max_x
            and vent_min_y <= c.y <= vent_max_y
            and c.z < top_z - VENT_LIP_BEVEL * 0.6
        )
        in_bore = any(
            math.hypot(c.x - sx, c.y - sy) <= SCREW_HOLE_RADIUS + 0.2 * PX
            and c.z < top_z - 0.35 * PX
            for sx, sy in SCREW_POSITIONS
        )
        if in_vent or in_bore:
            poly.material_index = 1

    mark_sharp_edges_and_smooth(body_obj.data, angle_deg=35.0)
    add_weighted_normal(body_obj)

    # Screen backing + perforated black grille mesh (no smiley)
    create_screen_backing(screen_back_mat, body_obj)
    create_perforated_screen_mesh(screen_mesh_mat, body_obj)

    # Lifted buttons with recessed stems
    create_lifted_square_button(button_mat, stem_mat, body_obj)
    create_lifted_round_button(button_mat, stem_mat, body_obj)

    # Futuristic corner Torx screws
    create_corner_screws(screw_mat, body_obj)

    bpy.context.view_layer.objects.active = body_obj
    body_obj.select_set(True)

    print(
        f"Created {body_obj.name}: dimensions={[round(v, 4) for v in body_obj.dimensions]}, "
        f"scale={[round(v, 4) for v in body_obj.scale]}"
    )

    if bpy.app.background:
        blend_path = Path(__file__).with_suffix(".blend")
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        print(f"Saved {blend_path}")


if __name__ == "__main__":
    main()
