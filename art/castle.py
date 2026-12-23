"""Build the main castle and export transparent sprites for Phaser."""
import sys
from pathlib import Path
from math import pi
from random import choice, uniform

import bpy
from mathutils import Matrix

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
from model import (aim, box, camera, dark, farmhouse, finish, floor, glass, iron,
                   material, scene, stone, vertices, wood)
from architecture import banner, flag, gold, portal, red, roof, slate, stone_fortress, tower

output = root / "assets" / "castle"
output.mkdir(exist_ok=True)
floor.scale = (2, 2, 2)
bpy.context.preferences.filepaths.save_version = 0
bark = material("Bark", "58341f")
pine = material("Pine", "c79256")


def curtain(side):
    start = len(vertices)
    for i in range(30):
        x = i-14.5
        for row in range(10):
            split = uniform(.32,.68)
            for offset, length in [((split-1)/2, split), (split/2, 1-split)]:
                box(choice(stone), x+offset, -17, .155+row*.31, length, 1.16+uniform(0,.04), .31)
        box(stone[1], x, -17, 3.18, 1, 1.45, .16)
        box(stone[2], x, -17.4, 3.55, .6, .54, .6)
        box(stone[1], x, -17.4, 3.89, .68, .63, .12)
        box(stone[0], x, -16.49, 3.35, 1, .28, .23)
    for x in [-12,-8,-4,0,4,8,12]:
        for i in range(9):
            box(stone[i%3], x, -17.62, .17+i*.34, .94-i*.05, 1.1-i*.09, .34)
    rotation = Matrix.Rotation(side*pi/2, 3, 'Z')
    for i in range(start, len(vertices)):
        vertices[i] = rotation @ vertices[i]


for side in range(4):
    curtain(side)
for x in [-17,17]:
    for y in [-17,17]:
        tower(x, y, 4, 19, True)
box(stone[3], -2, -17.7, 2.15, 5, 1.65, 4.3)
portal(-2, -18.58, 1.43, 2.12)
for x in [-4.25,.25]:
    tower(x, -17.8, 1.48, 13)
for i in range(5):
    box(stone[1], -3.6+i*.8, -18.36, 4.61, .49, .49, .64)
banner(-2, -18.64, 4.36, .32)
fort = finish("fortifications", 0, 0, .022)


def render(obj, size, resolution, elevation):
    for item in scene.objects:
        if item.type == 'MESH' and item != floor:
            item.hide_render = item != obj
    aim(obj.location.x, obj.location.y, size)
    camera.location.z += elevation - 1
    scene.render.resolution_x = scene.render.resolution_y = resolution
    scene.render.filepath = str(output / (obj.name + ".png"))
    bpy.ops.render.render(write_still=True)


def cottage(palette, walls):
    for i in range(8):
        box(choice(walls), -.34, .27, .13+i*.26, 2.64, 2.37, .255)
    for x in [-1.6, .93]:
        for y in [-.9,1.42]:
            box(dark, x, y, 1.05, .18, .18, 2.1)
    box(dark, -.75, -.96, .82, .85, .14, 1.64)
    for i in range(5):
        box(wood, -1.05+i*.15, -1.05, .8, .14, .09, 1.5)
    box(iron, .25, -1, 1.22, .71, .12, .78)
    box(glass, .25, -1.08, 1.22, .55, .06, .6)
    box(dark, .25, -1.13, 1.22, .07, .06, .62)
    roof(-.34,.27,3.15,2.83,2,1.35,palette)


cottage([wood,bark,material("Cedar", "895636")], [wood,bark])
for i in range(3):
    for j in range(4-i):
        y = -.45 + j*.42 + i*.21
        z = .2+i*.34
        for angle in [0, pi/4]:
            box(bark, 1.48, y, z, .99, .32, .32, (angle,0,0))
        box(pine, 1.99, y, z, .04, .27, .27)
box(bark, .24, -1.56, .26, .56, .56, .52)
box(pine, .24, -1.56, .53, .53, .53, .04)
box(iron, .24, -1.56, .68, .38, .11, .26)
box(wood, .53, -1.56, .96, .1, .1, .93, (0,.67,0))
lumber = finish("lumber", -6, -2, .009)

cottage(slate, stone)
for x in [1.32,1.8]:
    for j in range(3):
        for i in range(2 if j else 3):
            box(choice(stone), x, .88-j*.68, .16+i*.32, .46, .65, .3)
box(wood, 1.37, -1.28, 1.54, .2, .22, 3.08)
box(wood, .72, -1.28, 2.96, 2.21, .22, .19)
box(dark, .94, -1.28, 2.46, .16, .18, 1.22, (0,-pi/4,0))
for x in [.01,.23]:
    box(dark, x, -1.28, 1.95, .04, .045, 2)
box(stone[1], .12, -1.32, 1, .8, .56, .48)
quarry = finish("quarry", 6, 5, .012)

for i in range(9):
    box(choice(stone), 0, .45, .15+i*.3, 3.41, 2.29, .3)
roof(0,.45,3.87,2.72,2.63,1.31,slate)
portal(0,-.8,.57,1.22)
for x in [-1.34,1.34]:
    banner(x,-.81,2.58,.53)
    for i in range(3):
        box(wood, x+(i-1)*.23, -1.41, 1.04, .06, .06, 2.08)
        box(iron, x+(i-1)*.23, -1.41, 2.12, .13,.13,.31, (0,0,pi/4))
    box(dark,x,-1.45,.75,.97,.19,.16)
    box(red,x,-1.61,.71,.64,.11,.73)
    box(gold,x,-1.69,.71,.11,.04,.73)
flag(1.33,.48,4,.86)
barracks = finish("barracks", 6, -5, .012)

keep = stone_fortress(-3, 6)
farmer = farmhouse(-1,-6)

buildings = [lumber, quarry, farmer, barracks, keep]
# Leave room for the shadow cast past the eastern tower.
aim(0,0,72)
camera.location.z += 1
scene.render.resolution_x = scene.render.resolution_y = 2048
bpy.ops.wm.save_as_mainfile(filepath=str(root / "art" / "castle.blend"))
render(fort, 72, 2048, 2)
for obj in buildings:
    if obj == keep:
        render(obj, 20, 1024, 4.2)
    elif obj == barracks:
        render(obj, 12, 640, 1.9)
    else:
        render(obj, 9, 512, 1.7)
