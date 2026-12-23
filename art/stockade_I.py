"""Model and render a six-cell stretch of the first-tier palisade."""
import sys
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

art = Path(__file__).resolve().parent
sys.path.insert(0, str(art))
from model import aim, box, camera, faces, finish, floor, material, scene, sun, surfaces, vertices
from citadel import painted_material as paint

rng = Random(541)
length = 6
deck_top = 1.26
bark = [
    paint("Raw bark", "3e3126", tone, "a58b6f", (4.4, 4.4, .44))
    for tone in ("755940", "6e5847", "80684f", "8c7257")
]
cut = paint("Axe-cut tips", "88684a", "bd966b", "d1b188", (3, 3, .7))
rails = paint("Rough poles", "4b3929", "8a7057", "aa8e71", (.52, 4, 4))
crossbars = paint("Rough crossbars", "4b3929", "806750", "a5886b", (4, .49, 4))
boards = [
    paint("Split plank", "534031", tone, "b69b7a", (.28, 8, 4))
    for tone in ("917657", "9c8165", "856a53", "a88969")
]
twine = material("Hemp rope", "ac8b60")


def face(indices, surface):
    faces.append(tuple(indices))
    surfaces.append(surface)


def pole(points, radii, surface, tip_surface=None, sides=8):
    """Make a low-poly timber with a coherent irregular cross section."""
    points = [Vector(point) for point in points]
    frame = (points[-1] - points[0]).to_track_quat("Z", "Y")
    offsets = []
    for i in range(sides):
        angle = tau * i / sides
        offsets.append(frame @ Vector((cos(angle), sin(angle), 0)) * rng.uniform(.91, 1.07))
    start = len(vertices)
    for center, radius in zip(points, radii):
        vertices.extend(center + radius * offset for offset in offsets)
    face(range(start + sides - 1, start - 1, -1), surface)
    last_ring = len(points) - 1
    for ring in range(last_ring):
        mat = tip_surface if ring == last_ring - 1 and tip_surface else surface
        for i in range(sides):
            j = (i + 1) % sides
            k = start + ring * sides
            face((k + i, k + j, k + sides + j, k + sides + i), mat)
    face(range(start + last_ring * sides, start + (last_ring + 1) * sides), tip_surface or surface)


def lashing(x, y, z, radius):
    """Wrap rope around the timber junction in three slightly slanted turns."""
    points = []
    for i in range(31):
        angle = i * tau / 10
        points.append((x + cos(angle) * radius, y + sin(angle) * radius, z + i * .0035))
    for a, b in zip(points, points[1:]):
        pole((a, b), (.012, .012), twine, sides=5)


for i in range(25):
    x = (i + .5) * length / 25 - length / 2
    y = rng.uniform(-.031, .031)
    z = rng.uniform(2.31, 2.58)
    r = rng.uniform(.122, .138)
    lean = rng.uniform(-.043, .043)
    pole(((x, y, -.07), (x + lean * .4, y, 1.1),
          (x + lean, y + .02, z - rng.uniform(.19, .29)),
          (x + lean + .028, y + .007, z)),
         (r * 1.06, r, r * .93, .009), rng.choice(bark), cut)
finish("Palisade stakes", 0, 0, 0)

for z in (.54, 1.91):
    pole(((-3, .16, z), (-1.6, .167, z + .018), (1.3, .163, z - .023), (3, .157, z)),
         (.068, .081, .074, .063), rails)
    for x in (-2.62, -1.32, .03, 1.48, 2.63):
        lashing(x, .054, z - .046, .181)
finish("Lashed cross rails", 0, 0, 0)

for x in (-2.94, -1.49, 0, 1.48, 2.94):
    pole(((x, .99, -.05), (x + .025, 1.035, 1.13)), (.083, .077), rng.choice(bark), cut)
    pole(((x, .10, 1.105), (x, 1.12, 1.102)), (.078, .067), crossbars)
    pole(((x, .99, .32), (x, .24, 1.08)), (.047, .054), crossbars)
    lashing(x, 1.00, 1.028, .093)
pole(((-3, 1.02, 1.159), (3, 1.02, 1.159)), (.071, .068), rails)
finish("Walkway supports", 0, 0, 0)

for row, y in enumerate((.253, .457, .661, .865, 1.069)):
    middle = -.87 + row % 2 * .64
    joins = [-3, middle, middle + 2.04, 3]
    for left, right in zip(joins, joins[1:]):
        height = rng.uniform(.061, .082)
        width = rng.uniform(.184, .198)
        box(rng.choice(boards), (left + right) / 2, y, deck_top - height / 2,
            right - left - .012, width, height)
finish("Split plank walkway", 0, 0, .011)

# Match the other tier-one building previews. The guide and floor are separate from the model.
sun.rotation_euler = Vector((-.20, .84, -1.28)).to_track_quat("-Z", "Y").to_euler()
sun.data.energy = 4
scene.world.color = (.64, .69, .8)
floor.is_shadow_catcher = False
floor.data.materials.append(material("Preview meadow", "77734f"))
guide_mat = material("Guide lines", "9e9770")
for i in range(-5, 6):
    box(guide_mat, i, 0, .003, .010, 10, .004)
    box(guide_mat, 0, i, .005, 10, .010, .004)
finish("Preview grid", 0, 0, 0)
camera.rotation_euler.z += pi
aim(0, .4, 7.65)
camera.location.z += .27
scene.render.resolution_x = scene.render.resolution_y = 1080
scene.render.film_transparent = False
scene.cycles.samples = 12
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
bpy.context.preferences.filepaths.save_version = 0
scene.render.filepath = "//stockade-I-walkway.png"
bpy.ops.wm.save_as_mainfile(filepath=str(art / "stockade-I-walkway.blend"))
bpy.ops.render.render(write_still=True)
