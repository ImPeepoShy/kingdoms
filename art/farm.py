"""Build the farm study and bake its three independent Phaser sprites."""
import sys
from pathlib import Path
from random import choice
import bpy

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
from model import aim, box, farmhouse, finish, masonry, scene, stone
from crops import grain_plot

output = root / "assets" / "farm"
output.mkdir(exist_ok=True)
masonry(9, 1, 10, .31)
for x in [-4, 0, 4]:
    for i in range(10):
        box(choice(stone), x, -.53, .155 + i*.31, .76-i*.024, .85-i*.05, .31)
for i in range(9):
    x = i - 4
    box(stone[1], x, 0, 3.18, 1, 1.19, .16)
    box(choice(stone), x, -.3, 3.54, .62, .55, .56)
    box(stone[1], x, -.3, 3.86, .7, .64, .1)
wall = finish("wall", -1, 3.7, .023)

house = farmhouse(-2, -.25)

field = grain_plot(3, -.55)

objects = [wall, house, field]
aim(0, 1, 16)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root / "art" / "farm.blend"))
for obj in objects:
    for other in objects:
        other.hide_render = other != obj
    aim(obj.location.x, obj.location.y, 12)
    scene.render.filepath = str(output / (obj.name + ".png"))
    bpy.ops.render.render(write_still=True)
