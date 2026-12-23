"""First-tier wall with a continuous deck and a timber guardroom over it."""
import sys
from math import cos, sin, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

art = Path(__file__).resolve().parent
sys.path.insert(0, str(art))
from model import aim, box, camera, faces, finish, floor, material, scene, sun, surfaces, vertices
from citadel import painted_material as paint

rng = Random(79)
wall_half_length = 3.75
deck_half_width = .82
deck_top = 2.03
room_half_length = 1.04
roof_bottom = 3.62
roof_top = 3.76

bark = [paint("Rough timber", "3e3025", tone, "a5896d", (4.4, 4.4, .44))
        for tone in ("755940", "6e5847", "80684f", "8c7257")]
boards = [paint("Split plank", "534031", tone, "b69b7a", (7, .39, 3))
          for tone in ("917657", "9c8165", "856a53", "a88969")]
long_wood = paint("Rough rails", "47352a", "84674e", "b09477", (.48, 4, 4))
cross_wood = paint("Rough cross timber", "47352a", "84674e", "b09477", (4, .48, 4))
twine = material("Hemp rope", "ac8b60")


def face(indices, surface):
    faces.append(tuple(indices))
    surfaces.append(surface)


def pole(a, b, radius, surface, sides=8):
    a, b = Vector(a), Vector(b)
    rotation = (b - a).to_track_quat("Z", "Y")
    start = len(vertices)
    profile = [Vector((cos(tau * i / sides), sin(tau * i / sides), 0)) *
               rng.uniform(.93, 1.07) for i in range(sides)]
    for center, scale in ((a, radius), (b, radius * .95)):
        vertices.extend(center + rotation @ (point * scale) for point in profile)
    face(range(start + sides - 1, start - 1, -1), surface)
    face(range(start + sides, start + 2 * sides), surface)
    for i in range(sides):
        j = (i + 1) % sides
        face((start + i, start + j, start + sides + j, start + sides + i), surface)


# Two outer faces and a buried timber core carry the deck end to end.
for y in (-.62, .62):
    count = 33
    step = wall_half_length * 2 / count
    for i in range(count):
        x = -wall_half_length + (i + .5) * step
        pole((x, y + rng.uniform(-.015, .015), -.035),
             (x + rng.uniform(-.024, .024), y, 1.96),
             rng.uniform(.116, .132), rng.choice(bark))
box(bark[1], 0, 0, .95, 7.42, 1.20, 1.91)
for y in (-.748, .748):
    for z in (.19, .98, 1.91):
        box(long_wood, 0, y, z, 7.49, .15, .16)
        for x in (-3.23, -2.22, -1.32, 0, 1.32, 2.22, 3.23):
            for offset in (-.03, 0, .03):
                points = [(x + offset, y + .107 * cos(tau * i / 10),
                           z + .099 * sin(tau * i / 10)) for i in range(11)]
                for a, b in zip(points, points[1:]):
                    pole(a, b, .010, twine, 5)
finish("Wall body and lashed rails", 0, 0, .012)

# One deck mesh, including the floor inside the tower. No lintels or sill beams at floor level.
for i in range(35):
    pitch = 2 * wall_half_length / 35
    x = -wall_half_length + (i + .5) * pitch
    depth = 2 * deck_half_width + rng.uniform(-.025, .02)
    box(rng.choice(boards), x, 0, deck_top - .055, pitch - .006, depth, .11)
finish("Continuous deck through the tower", 0, 0, .009)

# End faces stay open, with posts outside the walking corridor.
for side in (-1, 1):
    y = side * (deck_half_width - .10)
    for x in (-room_half_length, room_half_length):
        pole((x, y, deck_top - .07), (x, y, roof_top + .33), .108, rng.choice(bark))
    box(long_wood, 0, y, roof_bottom - .055, 2.27, .16, .15)
for x in (-room_half_length, room_half_length):
    box(cross_wood, x, 0, roof_bottom - .05, .18, 1.62, .15)
finish("Tower frame and two open ends", 0, 0, .012)

for side in (-1, 1):
    y = side * (deck_half_width - .10)
    for i in range(11):
        # A shallow slit in the side facing the courtyard gives a view through the room.
        x = (i - 5) * .172
        if side == 1 and 4 <= i <= 6:
            box(rng.choice(bark), x, y, deck_top + .48, .17, .086, .96)
            box(rng.choice(bark), x, y, roof_bottom - .155, .17, .086, .31)
        else:
            box(rng.choice(bark), x, y, (deck_top + roof_bottom) / 2,
                .17, .087, roof_bottom - deck_top)
    finish("Courtyard wall with lookout slit" if side == 1 else "Outer tower wall", 0, 0, .01)

# Flat roof doubles as the standing platform. A small opening leaves space for a ladder.
for i in range(12):
    x = (i - 5.5) * .19
    if 7 <= i <= 9:
        box(rng.choice(boards), x, -.345, roof_top - .06, .184, 1.03, .12)
        box(rng.choice(boards), x, .731, roof_top - .06, .184, .24, .12)
    else:
        box(rng.choice(boards), x, 0, roof_top - .06, .184, 1.72, .12)
for y in (-.72, .72):
    box(long_wood, 0, y, roof_top + .258, 2.21, .075, .085)
    for x in (-.57, 0, .57):
        box(bark[1], x, y, roof_top + .12, .062, .067, .28)
for x in (-room_half_length, room_half_length):
    box(cross_wood, x, 0, roof_top + .258, .082, 1.47, .085)
finish("Open upper platform", 0, 0, .012)

for x in (.30, .67):
    pole((x, .55, deck_top), (x, .33, roof_top + .09), .040, bark[2], 7)
for i in range(6):
    t = (i + 1) / 7
    y = .55 - .22 * t
    z = deck_top + (roof_top - deck_top) * t
    pole((.27, y, z), (.70, y, z), .029, cross_wood, 7)
finish("Ladder at the side of the passage", 0, 0, 0)

pole((-.99, -.64, roof_top), (-1.05, -.68, 5.04), .043, bark[0])
finish("Pennant pole", 0, 0, 0)
cloth = paint("Unbleached cloth", "8c7455", "b8a484", "d3c09d", (1.2, 1.2, 2))
rows = 12
for i in range(rows + 1):
    u = i / rows
    wave = .065 * sin(u * tau * 1.17) * u
    vertices.append((-1.03 + .76 * u, -.68 + wave, 4.94 - .11 * u))
    vertices.append((-1.03 + .76 * u, -.68 + wave,
                     4.55 + .15 * u + .10 * (1 - abs(2 * u - 1))))
for i in range(rows):
    face((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2), cloth)
finish("Worn cloth pennant", 0, 0, 0)

sun.rotation_euler = Vector((-.20, .84, -1.28)).to_track_quat("-Z", "Y").to_euler()
sun.data.energy = 4
scene.world.color = (.64, .69, .8)
floor.is_shadow_catcher = False
floor.data.materials.append(material("Preview meadow", "77734f"))
guide = material("Guide lines", "9e9770")
for i in range(-6, 7):
    box(guide, i, 0, .003, .010, 12, .004)
    box(guide, 0, i, .005, 12, .010, .004)
finish("Preview grid", 0, 0, 0)
camera.rotation_euler.z = tau / 3
aim(0, 0, 10.1)
camera.location.z += .83
scene.render.resolution_x = 1280
scene.render.resolution_y = 980
scene.render.film_transparent = False
scene.cycles.samples = 8
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
bpy.context.preferences.filepaths.save_version = 0
scene.render.filepath = "//stockade-I-guardroom.png"
bpy.ops.wm.save_as_mainfile(filepath=str(art / "stockade-I-guardroom.blend"))
bpy.ops.render.render(write_still=True)

# The side cutaway shows the same deck passing through both openings.
bpy.data.objects["Courtyard wall with lookout slit"].hide_render = True
scene.render.filepath = "//stockade-I-guardroom-cutaway.png"
bpy.ops.render.render(write_still=True)
