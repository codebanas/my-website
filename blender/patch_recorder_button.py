"""Replace the old button emblem in the loaded recorder scene and save a copy."""

from pathlib import Path
import runpy

import bpy


def main():
    if not bpy.data.filepath:
        raise RuntimeError("Open your original recorder scene first.")

    source = Path(bpy.data.filepath)
    output = source.with_name("cube_192x192x48_asterisk.blend")
    if output.exists():
        raise FileExistsError(f"Move or rename the existing output first: {output}")

    cap = bpy.data.objects.get("Button_Round")
    old = bpy.data.objects.get("Vayne_Eye")
    if cap is None or old is None or old.parent != cap or not old.data.materials:
        raise RuntimeError("This scene does not contain the original Vayne Eye on Button_Round.")

    generator = Path(__file__).with_name("cube_192x192x48.py")
    create_emblem = runpy.run_path(str(generator))["create_vayn_asterisk_emblem"]
    create_emblem(old.data.materials[0], cap)
    bpy.data.objects.remove(old, do_unlink=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True, copy=True)
    print(f"Saved {output}")


if __name__ == "__main__":
    main()
