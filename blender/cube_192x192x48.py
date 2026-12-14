"""Build the 192x192x48 px rounded handheld/console device in Blender."""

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

# Square button (middle-right)
SQ_BTN_X = 59 * PX
SQ_BTN_Y = -12 * PX
SQ_BTN_SIZE = 32 * PX
SQ_BTN_CORNER_RADIUS = 4 * PX
SQ_BTN_HEIGHT = 8 * PX  # 2px embedded + 6px proud of top surface
SQ_BTN_BEVEL = 2.0 * PX

# Round button (bottom-right)
RD_BTN_X = 59 * PX
RD_BTN_Y = -58 * PX
RD_BTN_RADIUS = 17 * PX
RD_BTN_HEIGHT = 8.5 * PX  # 2px embedded + 6.5px proud of top surface
RD_BTN_BEVEL = 2.0 * PX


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
    # Build cutter extending above top surface (+Z) so top cap bevels/flares cleanly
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

    # Subtle bottom bevel inside the pocket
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

    # Create a sloped/beveled upper collar right at the top surface Z = +BODY_HEIGHT/2
    if lip_bevel > 0.0:
        # Cut a horizontal loop near the surface and flare the upper portion outward
        surface_local_z = total_h * 0.5 - top_pad
        lip_bot_z = surface_local_z - lip_bevel
        bmesh.ops.bisect_plane(
            bm,
            geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
            plane_co=(0.0, 0.0, lip_bot_z),
            plane_no=(0.0, 0.0, 1.0),
        )
        # Scale top portion slightly outward in XY around perimeter normals
        for v in bm.verts:
            if v.co.z > lip_bot_z + 1e-5:
                # Push outward along XY based on face normals of connected side faces
                side_normals = [
                    f.normal
                    for f in v.link_faces
                    if abs(f.normal.z) < 0.2
                ]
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


def create_screen_pane(
    material: bpy.types.Material,
    parent: bpy.types.Object,
) -> bpy.types.Object:
    pane_w = SCREEN_W - 2 * PX
    pane_h = SCREEN_H - 2 * PX
    pane_t = 1.5 * PX

    bm = create_rounded_box_bmesh(
        width=pane_w,
        depth=pane_h,
        height=pane_t,
        corner_radius=max(1 * PX, SCREEN_CORNER_RADIUS - 1 * PX),
        edge_bevel=0.4 * PX,
        corner_segments=10,
        edge_segments=2,
    )
    mesh = bpy.data.meshes.new("Screen_Display_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)
    mark_sharp_edges_and_smooth(mesh)

    obj = bpy.data.objects.new("Screen_Display", mesh)
    bpy.context.scene.collection.objects.link(obj)
    pocket_floor_z = BODY_HEIGHT * 0.5 - SCREEN_DEPTH
    obj.location = (SCREEN_X, SCREEN_Y, pocket_floor_z + pane_t * 0.5)
    obj.parent = parent
    add_weighted_normal(obj)
    return obj


def create_square_button(
    material: bpy.types.Material,
    parent: bpy.types.Object,
) -> bpy.types.Object:
    bm = create_rounded_box_bmesh(
        width=SQ_BTN_SIZE,
        depth=SQ_BTN_SIZE,
        height=SQ_BTN_HEIGHT,
        corner_radius=SQ_BTN_CORNER_RADIUS,
        edge_bevel=SQ_BTN_BEVEL,
        corner_segments=8,
        edge_segments=4,
    )
    mesh = bpy.data.meshes.new("Button_Square_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)
    mark_sharp_edges_and_smooth(mesh)

    obj = bpy.data.objects.new("Button_Square", mesh)
    bpy.context.scene.collection.objects.link(obj)
    embed_z = 2 * PX
    obj.location = (
        SQ_BTN_X,
        SQ_BTN_Y,
        BODY_HEIGHT * 0.5 - embed_z + SQ_BTN_HEIGHT * 0.5,
    )
    obj.parent = parent
    add_weighted_normal(obj)
    return obj


def create_round_button(
    material: bpy.types.Material,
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
        depth=RD_BTN_HEIGHT,
    )
    top_z = RD_BTN_HEIGHT * 0.5
    top_edges = [
        e
        for e in bm.edges
        if abs(e.verts[0].co.z - top_z) < 1e-5 and abs(e.verts[1].co.z - top_z) < 1e-5
    ]
    bmesh.ops.bevel(
        bm,
        geom=top_edges,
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
    mesh.materials.append(material)
    mark_sharp_edges_and_smooth(mesh)

    obj = bpy.data.objects.new("Button_Round", mesh)
    bpy.context.scene.collection.objects.link(obj)
    embed_z = 2 * PX
    obj.location = (
        RD_BTN_X,
        RD_BTN_Y,
        BODY_HEIGHT * 0.5 - embed_z + RD_BTN_HEIGHT * 0.5,
    )
    obj.parent = parent
    add_weighted_normal(obj)
    return obj


def main() -> None:
    clear_scene_meshes()

    body_mat = get_or_create_material("Body_Mat", (0.76, 0.77, 0.80, 1.0), roughness=0.42)
    screen_mat = get_or_create_material("Screen_Mat", (0.04, 0.045, 0.06, 1.0), roughness=0.12)
    vent_mat = get_or_create_material("Vent_Mat", (0.09, 0.095, 0.11, 1.0), roughness=0.75)
    button_mat = get_or_create_material("Button_Mat", (0.88, 0.89, 0.92, 1.0), roughness=0.35)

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

    # Color the recessed interior of each speaker vent dark charcoal
    top_z = BODY_HEIGHT * 0.5
    vent_min_x = VENT_X - VENT_W * 0.5 - 0.5 * PX
    vent_max_x = VENT_X + VENT_W * 0.5 + 0.5 * PX
    vent_min_y = min(VENT_Y_LIST) - VENT_H * 0.5 - 0.5 * PX
    vent_max_y = max(VENT_Y_LIST) + VENT_H * 0.5 + 0.5 * PX
    for poly in body_obj.data.polygons:
        c = poly.center
        if (
            vent_min_x <= c.x <= vent_max_x
            and vent_min_y <= c.y <= vent_max_y
            and c.z < top_z - VENT_LIP_BEVEL * 0.6
        ):
            poly.material_index = 1

    mark_sharp_edges_and_smooth(body_obj.data, angle_deg=35.0)
    add_weighted_normal(body_obj)

    # Add inner screen display + square and round buttons
    create_screen_pane(screen_mat, body_obj)
    create_square_button(button_mat, body_obj)
    create_round_button(button_mat, body_obj)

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
