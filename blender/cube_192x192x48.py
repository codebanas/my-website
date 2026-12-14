"""Create a 192x192x48 px starter box in Blender and save/export it."""

from pathlib import Path
import bmesh
import bpy

# Dimensions in pixels (100 px = 1 Blender meter -> 1.92m x 1.92m x 0.48m)
WIDTH_PX = 192
DEPTH_PX = 192
HEIGHT_PX = 48
PX_TO_BLENDER = 0.01

OBJECT_NAME = "Cube_192x192x48"


def remove_existing_starter_cubes() -> None:
    for name in ("Cube", OBJECT_NAME):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            mesh = obj.data if obj.type == "MESH" else None
            bpy.data.objects.remove(obj, do_unlink=True)
            if mesh is not None and mesh.users == 0:
                bpy.data.meshes.remove(mesh)


def create_box(name: str, width: float, depth: float, height: float) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(width, depth, height), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)

    mat = bpy.data.materials.get("Starter_Material") or bpy.data.materials.new("Starter_Material")
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = (0.85, 0.85, 0.9, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.4
    mesh.materials.append(mat)

    return obj


def main() -> None:
    remove_existing_starter_cubes()

    width = WIDTH_PX * PX_TO_BLENDER
    depth = DEPTH_PX * PX_TO_BLENDER
    height = HEIGHT_PX * PX_TO_BLENDER

    obj = create_box(OBJECT_NAME, width, depth, height)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    print(
        f"Created {obj.name}: dimensions={[round(v, 4) for v in obj.dimensions]}, "
        f"scale={[round(v, 4) for v in obj.scale]}"
    )

    if bpy.app.background:
        blend_path = Path(__file__).with_suffix(".blend")
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        print(f"Saved {blend_path}")


if __name__ == "__main__":
    main()
