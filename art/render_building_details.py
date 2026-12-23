"""Render high-density, tightly cropped game sprites from the existing Blender scenes.

The original preview and gameplay PNGs remain intact for menus and fallbacks.
Ground shadows are rendered separately, like the stockade modules, to avoid
scaling geometry and shadow together. Every cropped sprite retains the exact original orthographic camera, ground
anchor, and full-image span; the generated manifest maps the crop back onto
that same square in the game.
Run: blender -b -t 6 --python-exit-code 1 -P art/render_building_details.py
Optional: -- --only house or -- --inspect
"""
import argparse
import json
import math
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "castle"
MANIFEST = ASSETS / "building-details.json"
SMALL = ("lumber", "quarry", "farm", "barracks", "house")
BUILDINGS = {
    key: (f"{key}-I-4x4.blend", f"{key}-I-4x4.png", 9, 1.7, 2048)
    for key in SMALL
}
BUILDINGS.update({
    "keep-I": ("citadel-nordic-I-12x12.blend", "keep-nordic-I-12x12.png", 38, 5.5, 6144),
    "keep-II": ("citadel-nordic-II-12x12.blend", "keep-nordic-II-12x12.png", 38, 5.5, 6144),
})


def alpha_bounds(path):
    img = bpy.data.images.load(str(path), check_existing=False)
    w, h = img.size
    pixels = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(pixels)
    rows, cols = np.nonzero(pixels.reshape((h, w, 4))[:, :, 3] > 0.08)
    bpy.data.images.remove(img)
    if not len(rows):
        raise ValueError(f"No opaque pixels in {path}")
    # Blender stores image rows bottom-up. Keep a generous border around
    # transparent shadows and slightly different high-resolution edge pixels.
    pad = 0.055
    return (max(0., cols.min() / w - pad), max(0., rows.min() / h - pad),
            min(1., (cols.max() + 1) / w + pad), min(1., (rows.max() + 1) / h + pad))


def crop(bounds, requested):
    l, b, r, t = bounds
    # Stay under the conservative 4096 texture limit even on older GPUs.
    max_extent = max(r - l, t - b)
    resolution = min(requested, int(4092 / max_extent) // 256 * 256)
    x0, y0 = math.floor(l * resolution), math.floor(b * resolution)
    x1, y1 = math.ceil(r * resolution), math.ceil(t * resolution)
    return resolution, x0, y0, x1, y1


def png_size(file):
    with file.open("rb") as stream:
        return struct.unpack(">II", stream.read(24)[16:24])


def render(key, inspect):
    scene_file, original, span, elevation, requested = BUILDINGS[key]
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / "art" / scene_file))
    scene = bpy.context.scene
    floor = bpy.data.objects.get("Shadow catcher")
    guide = bpy.data.objects.get("4 x 4 plot guide") or bpy.data.objects.get("One-unit grid and plot border")
    if floor is None or guide is None or scene.camera is None:
        raise RuntimeError(f"Unexpected scene layout for {key}")
    bounds = alpha_bounds(ASSETS / original)
    resolution, x0, y0, x1, y1 = crop(bounds, requested)
    print(f"BUILDING {key}: full {resolution} px, crop {x1-x0}x{y1-y0}, bounds {bounds}", flush=True)
    if inspect:
        return

    guide.hide_render = True
    floor.is_shadow_catcher = True
    camera = scene.camera
    camera.data.ortho_scale = span
    camera.location = Vector((0, 0, elevation)) + camera.rotation_euler.to_matrix() @ Vector((0, 0, 30))
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = resolution
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 6
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    scene.render.use_persistent_data = False

    # Reproduce the original soft ground shadow independently of the visible
    # geometry. The detailed render can then be safely cropped around the model.
    geometry = [obj for obj in scene.objects if obj.type == "MESH" and obj != floor and obj != guide]
    for obj in geometry:
        obj.visible_camera = False
    scene.render.use_border = False
    scene.render.use_crop_to_border = False
    shadow_res = 1024 if key.startswith("keep") else 512
    scene.render.resolution_x = scene.render.resolution_y = shadow_res
    scene.cycles.samples = 12
    scene.render.filepath = str(ASSETS / (Path(original).stem + "-shadow.png"))
    bpy.ops.render.render(write_still=True)

    for obj in geometry:
        obj.visible_camera = True
    floor.hide_render = True
    scene.render.resolution_x = scene.render.resolution_y = resolution
    scene.render.use_border = True
    scene.render.use_crop_to_border = True
    scene.render.border_min_x = x0 / resolution
    scene.render.border_max_x = x1 / resolution
    scene.render.border_min_y = y0 / resolution
    scene.render.border_max_y = y1 / resolution
    scene.cycles.samples = 24
    output = ASSETS / (Path(original).stem + "-hi.png")
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)
    width, height = png_size(output)
    if abs(width - (x1 - x0)) > 1 or abs(height - (y1 - y0)) > 1:
        raise RuntimeError(f"Unexpected render size {width}x{height} for {key}")
    result = {
        "left": x0 / resolution,
        "top": (resolution - y1) / resolution,
        "width": width / resolution,
        "height": height / resolution,
        "pixelsPerSpan": resolution,
        "pixelWidth": width,
        "pixelHeight": height,
    }
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    manifest[key] = result
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"FINISHED {key}: {width}x{height} ({resolution} px full scale)", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--inspect", action="store_true")
    parser.add_argument("--only", nargs="+", choices=list(BUILDINGS))
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    for name in args.only or BUILDINGS:
        render(name, args.inspect)
