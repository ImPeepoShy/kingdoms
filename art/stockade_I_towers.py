"""Model matching straight-wall and corner guardhouses for the first-tier stockade."""
import json
import sys
from math import cos, sin, tau
from pathlib import Path
from random import Random

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

art = Path(__file__).resolve().parent
sys.path.insert(0, str(art))
from model import aim, box, camera, faces, finish, floor, material, scene, sun, surfaces, vertices
from citadel import painted_material as paint

rng = Random(87)
half_width = .41
tower_joint = .66
walk = 2.03
tower_floor = walk + .13
platform = tower_floor + .95
flag_top = platform + 1.19
bark = [paint("Rough timber", "403127", tone, "a78c72", (4.1, 4.1, .42))
        for tone in ("755940", "6e5847", "80684f", "8c7257")]
boards = [paint("Split plank", "534031", tone, "b69b7a", (6, .35, 3))
          for tone in ("917657", "9c8165", "856a53", "a88969")]
rail = paint("Weathered rails", "47352a", "84674e", "b09477", (.48, 4, 4))
cross = paint("Crossbeams", "47352a", "84674e", "b09477", (4, .48, 4))
hemp = material("Hemp rope", "ac8b60")
trim = paint("Worn blue-green paint", "29403b", "476962", "728a73", (1.8, 1.8, .57))
cloth = paint("Weathered blue-green linen", "233d38", "527971", "93a493", (1.2, 1.2, 2))
seam = material("Dark end splits", "5f452e")


def face(indices, surface):
    faces.append(tuple(indices))
    surfaces.append(surface)


def pole(a, b, radius, surface, sides=8):
    a, b = Vector(a), Vector(b)
    rotation = (b - a).to_track_quat("Z", "Y")
    start = len(vertices)
    for center, scale in ((a, radius), (b, radius * .96)):
        for i in range(sides):
            angle = tau * i / sides
            vertices.append(center + rotation @ Vector((cos(angle), sin(angle), 0)) * scale)
    face(range(start + sides - 1, start - 1, -1), surface)
    face(range(start + sides, start + 2 * sides), surface)
    for i in range(sides):
        j = (i + 1) % sides
        face((start + i, start + j, start + sides + j, start + sides + i), surface)


def wall(left, right, angle, origin, name, parapet=-1, detailed=False):
    """Make a wall wing whose deck and rails end at the tower base."""
    run = right - left
    center = (left + right) / 2
    log_count = round(run / .22)
    box(bark[1], center, 0, (walk - .11) / 2, run, .49, walk - .11)
    for side in (-1, 1):
        y = side * .27
        for i in range(log_count):
            x = left + (i + .5) * run / log_count
            box(rng.choice(bark), x, y + rng.uniform(-.021, .023), (walk - .11) / 2,
                run / log_count + .006, rng.uniform(.153, .193), walk - .07,
                (0, rng.uniform(-.012, .012), rng.uniform(-.051, .051)))
        brace_y = side * .352
        for z, height in ((.17, .18), (.70, .105), (1.91, .21)):
            box(rail, center, brace_y, z, run, .112, height)
            for i in range(round(run / 1.18)):
                x = left + (i + .5) * run / round(run / 1.18)
                for offset in (-.023, 0, .023):
                    points = [(x + offset, brace_y + .074 * cos(tau * j / 8),
                               z + .099 * sin(tau * j / 8)) for j in range(9)]
                    for a, b in zip(points, points[1:]):
                        pole(a, b, .010, hemp, 5)
        bay_count = max(1, round(run / 1.45))
        for i in range(bay_count):
            x = left + (i + .5) * run / bay_count
            post_top = walk - .10
            if side == parapet:
                post_top = walk + rng.uniform(.20, .32)
            box(bark[2], x, side * .347, (post_top + .10) / 2, .152, .125, post_top - .10,
                (side * .025, 0, rng.uniform(-.035, .035)))
    count = round(run / .20)
    pitch = run / count
    for i in range(count):
        x = left + (i + .5) * pitch
        depth = 2 * half_width + rng.uniform(-.015, .015)
        if detailed:
            deck_board(x, 0, walk, pitch - .012, depth, .11, i)
        else:
            box(rng.choice(boards), x, 0, walk - .055, pitch - .006, depth, .11)
    if detailed:
        for side in (-1, 1):
            for x in (left + .21, center, right - .21):
                for z in (.17, .70, 1.91):
                    pole((x, side * .399, z), (x, side * .424, z), .024, bark[3], 6)
    segment = finish(name, *origin, .014 if detailed else .008)
    segment.rotation_euler.z = angle
    return segment


def footing(origin):
    """A chamfered timber column with a broad foot, narrower shaft and flared crown."""
    rings = [
        (-.035, .91, .18), (.105, .94, .18), (.22, .94, .18),
        (.27, .84, .17), (.40, .80, .16), (.56, .71, .14),
        (1.53, .70, .14), (1.69, .77, .16), (1.87, .87, .18),
        (1.91, .95, .18), (2.05, .95, .18), (tower_floor - .075, .91, .17),
    ]
    for z, width, chamfer in rings:
        edge = width - chamfer
        corners = [(-edge, -width), (edge, -width), (width, -edge), (width, edge),
                   (edge, width), (-edge, width), (-width, edge), (-width, -edge)]
        vertices.extend((x, y, z) for x, y in corners)
    face(range(7, -1, -1), bark[0])
    for row in range(len(rings) - 1):
        for i in range(8):
            j = (i + 1) % 8
            k = 8 * row
            band = row in (1, 2, 8, 9, 10)
            timber = (rail if i % 4 == 0 else cross) if band else bark[i % len(bark)]
            if row == 9:
                timber = trim
            face((k + i, k + j, k + 8 + j, k + 8 + i), timber)
    face(range(len(vertices) - 8, len(vertices)), bark[2])

    # Individual hewn staves mark the narrow section; the wall meets it behind the rim.
    for side in (-1, 1):
        for i in range(6):
            p = (i - 2.5) * .182
            timber = bark[(i + 2) % len(bark)]
            box(timber, p, side * .697, 1.045, .171, .038, .987)
            box(timber, side * .697, p, 1.045, .038, .171, .987)
    for i in range(10):
        x = (i - 4.5) * .176
        span = 1.60 if i in (0, 9) else 1.77
        box(rng.choice(boards), x, 0, tower_floor - .053, .170, span, .106)
    return finish("Timber column with flared foot and crown", *origin, .011)


def deck_board(x, y, top, width, length, thickness, index, timber=None):
    box(timber or rng.choice(boards), x, y, top - thickness / 2, width, length, thickness)
    if index % 3 == 0:
        # A tapered split from the end of a few planks stays visible at close range.
        end = y + length * .48 * (-1 if index % 2 else 1)
        tip = end + (y - end) * .54
        z = top + .0013
        start = len(vertices)
        vertices.extend(((x - .018, end, z), (x - .004, end, z), (x - .012, tip, z)))
        face((start, start + 1, start + 2), seam)


def tower(origin, detailed=False):
    shell_start = len(vertices)
    for x in (-.77, .77):
        for y in (-.77, .77):
            pole((x, y, tower_floor - .05), (x, y, platform - .10), .107, rng.choice(bark))
    sill, lintel = tower_floor + .31, tower_floor + .60
    shell_high = platform - .10
    for side in range(4):
        face_start = len(vertices)
        for i in range(9):
            x = (i - 4) * .169
            timber = rng.choice(bark)
            slits = (2, 6) if side % 2 == 0 else (3, 4, 5)
            if i in slits:
                box(timber, x, .75, (tower_floor + sill) / 2, .167, .10, sill - tower_floor)
                box(timber, x, .75, (lintel + shell_high) / 2, .167, .10, shell_high - lintel)
            else:
                box(timber, x, .75, (tower_floor + shell_high) / 2, .167, .10, shell_high - tower_floor)
        beam = rail if side % 2 == 0 else cross
        box(beam, 0, .775, sill - .038, 1.62, .14, .076)
        box(beam, 0, .775, platform - .112, 1.74, .16, .126)
        angle = side * tau / 4
        for i in range(face_start, len(vertices)):
            x, y, z = vertices[i]
            vertices[i] = (x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), z)

    # Splayed framing narrows the base and leaves the upper deck visibly overhanging.
    for i in range(shell_start, len(vertices)):
        x, y, z = vertices[i]
        t = min(1, max(0, (z - tower_floor) / (platform - .14 - tower_floor)))
        scale = .83 + .17 * t
        vertices[i] = (x * scale, y * scale, z)
    for sign_x in (-1, 1):
        for sign_y in (-1, 1):
            pole((.63 * sign_x, .63 * sign_y, tower_floor + .13),
                 (.84 * sign_x, .84 * sign_y, platform - .12), .055, bark[2], 7)
    shell = finish("Splayed guardroom with lookout slits", *origin, .016 if detailed else .009)

    # The planked ceiling is the lookout deck, with a closed wooden access hatch.
    for i in range(10):
        x = (i - 4.5) * .177
        if i in (5, 6, 7):
            box(rng.choice(boards), x, -.345, platform - .064, .171, 1.09, .128)
            box(rng.choice(boards), x, .789, platform - .064, .171, .20, .128)
            box(boards[2], x, .444, platform - .055, .170, .482, .126)
        else:
            if detailed:
                deck_board(x, 0, platform, .166, 1.78, .128, i)
            else:
                box(rng.choice(boards), x, 0, platform - .064, .171, 1.78, .128)
    for y in (.22, .67):
        box(rail, .264, y, platform + .027, .50, .064, .041)
    for i in (-1, 1):
        for j in (-1, 1):
            cap = (i * .84, j * .84, platform + .31 + rng.uniform(-.02, .03))
            pole((i * .77, j * .77, platform - .10), cap, .090, rng.choice(bark))
            pole((cap[0], cap[1], cap[2] - .095), cap, .092, trim)
        profile = [(-.82, .246), (-.46, .167), (.02, .146), (.45, .177), (.82, .253)]
        for (start, low), (end, high) in zip(profile, profile[1:]):
            pole((i * .80, start, platform + low), (i * .80, end, platform + high), .048, cross)
            pole((start, i * .80, platform + low), (end, i * .80, platform + high), .048, rail)
        for j in (-.27, .27):
            box(bark[1], i * .77, j, platform + .078, .056, .064, .156)
            box(bark[1], j, i * .77, platform + .078, .064, .056, .156)
    pole((-.77, -.77, platform), (-.80, -.79, flag_top), .036, bark[0])
    start = len(vertices)
    for i in range(13):
        u = i / 12
        wave = .085 * sin(u * tau * 1.2) * u
        x, y = -.80 - .29 * u + wave, -.79 + .73 * u
        vertices.extend(((x, y, flag_top - .09 - .12 * u),
                         (x, y, flag_top - .53 + .22 * u + .09 * sin(u * tau / 2))))
    for i in range(start, start + 24, 2):
        face((i, i + 1, i + 3, i + 2), cloth)
    roof = finish("Open lookout deck with hatch and linen flag", *origin, .009)

    for x in (.094, .43):
        pole((x, .61, tower_floor), (x, .44, platform - .13), .04, bark[2], 7)
    for i in range(1, 4):
        t = i / 4
        z = tower_floor + (platform - .13 - tower_floor) * t
        y = .61 - .17 * t
        pole((.076, y, z), (.45, y, z), .026, cross, 7)
    ladder = finish("Interior ladder to the hatch", *origin, 0)
    return shell, roof, ladder


def paint_detail_modules(objects):
    # Match the existing wood hues, with fewer cloudy strokes and clearer boards and bevels.
    tones = {}
    for surface, main in zip(bark, ("74513a", "634a38", "816046", "956e4e")):
        tones[surface] = paint("Split face grain", "4f3729", main, "a77e58", (4.8, 4.8, .26))
    for surface, main in zip(boards, ("a17c52", "ad895f", "876847", "b79569")):
        tones[surface] = paint("Adzed deck grain", "715135", main, "c4a474", (7.2, .28, 4.2))
    tones[rail] = paint("Edge-worn oak rail", "4d3222", "7e573b", "ab815b", (.22, 6, 6))
    tones[cross] = paint("Edge-worn crossbeam", "4d3222", "7e573b", "ab815b", (6, .22, 6))
    tones[trim] = paint("Blue-green painted band", "2a433b", "487367", "779187", (2.1, 2.1, .59))
    for obj in objects:
        for slot in obj.material_slots:
            slot.material = tones.get(slot.material, slot.material)


def group(name, objects):
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    for obj in objects:
        for previous in list(obj.users_collection):
            previous.objects.unlink(obj)
        collection.objects.link(obj)


def lighting():
    sun.rotation_euler = Vector((-.20, .84, -1.28)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 4
    scene.world.color = (.64, .69, .8)


def render_preview():
    camera.rotation_euler.z = tau / 3
    view_right = Vector((cos(camera.rotation_euler.z), sin(camera.rotation_euler.z), 0))
    straight = tuple(-4.18 * view_right.xy)
    corner = tuple(3.12 * view_right.xy)
    group("Straight wall tower", [
        wall(-3.55, -tower_joint, 0, straight, "West walk"),
        wall(tower_joint, 3.55, 0, straight, "East walk"),
        footing(straight),
        *tower(straight),
    ])
    group("Corner wall tower", [
        wall(tower_joint, 4.06, 0, corner, "East wing"),
        wall(tower_joint, 3.93, tau / 4, corner, "North wing", parapet=1),
        footing(corner),
        *tower(corner),
    ])
    lighting()
    floor.is_shadow_catcher = False
    floor.data.materials.append(material("Preview meadow", "77734f"))
    guide = material("Guide lines", "9e9770")
    for i in range(-10, 11):
        box(guide, i, 0, .003, .010, 20, .004)
        box(guide, 0, i, .005, 20, .010, .004)
    finish("Preview grid", 0, 0, 0)
    aim(0, 0, 14.8)
    camera.location.z += .86
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1060
    scene.render.film_transparent = False
    scene.cycles.samples = 10
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
    bpy.context.preferences.filepaths.save_version = 0
    scene.render.filepath = "//stockade-I-towers.png"
    bpy.ops.wm.save_as_mainfile(filepath=str(art / "stockade-I-towers.blend"))
    bpy.ops.render.render(write_still=True)


def gate(origin, half_span):
    """Keep the original entrance in the same position, using the stockade's timber."""
    for side in (-1, 1):
        x = side * (half_span - .15)
        for y in (-.33, .33):
            pole((x, y, -.04), (x, y, 2.77), .166, rng.choice(bark))
        for z in (.21, 1.89, 2.55):
            box(cross, x, 0, z, .34, .89, .14)
        for i in range(10):
            x = side * (.14 + i * .176)
            box(rng.choice(bark), x, -.07, 1.05, .174, .18, 2.10)
        for y in (-.18, .04):
            for z in (.36, 1.76):
                box(rail, side * .94, y, z, 1.77, .12, .135)
            pole((side * .18, y, .43), (side * 1.69, y, 1.68), .065, rail, 7)
    box(rail, 0, 0, 2.25, 4.09, .69, .22)
    box(trim, 0, 0, 2.49, 4.20, .87, .12)
    for i in range(19):
        box(rng.choice(boards), (i - 9) * .224, 0, 2.59, .216, .91, .104)
    for y in (-.39, .39):
        pole((-1.94, y, 2.92), (1.94, y, 2.92), .054, rail, 7)
        for x in (-1.88, -.95, 0, .95, 1.88):
            pole((x, y, 2.60), (x, y, 3.00), .063, rng.choice(bark), 7)
    return finish("Double timber gate", *origin, .012)


def render_game(details_only=False, corners_only=False):
    # Export every junction with its neighbouring wall walks as a single sprite.
    # The low-resolution perimeter is only a shadow catcher behind these modules.
    radius = 17
    gate_center, gate_half_span = -2, 2.04
    details = {}
    for side in range(4):
        angle = side * tau / 4
        x_axis = Vector((cos(angle), sin(angle)))
        wall_origin = radius * Vector((sin(angle), -cos(angle)))
        tower_x = 8 if side == 0 else 0
        first_cut = -9.5 if side == 0 else -8.5
        last_cut = 12.5 if side == 0 else 8.5

        def place(local_x):
            return tuple(wall_origin + local_x * x_axis)

        def add_module(name, parts, left, right, center=None, span=None):
            objects = [part for part in parts if part is not None]
            paint_detail_modules(objects)
            group(name, objects)
            center = center or place((left + right) / 2)
            span = span or max(11.5, (right - left) * 1.25 + 4)
            details[f"side-{side}-{name.lower().replace(' ', '-')}"] = (
                objects, center, span, 1.68, 2400)

        corner_origin = place(-radius)
        incoming_side = (side - 1) % 4
        incoming_angle = incoming_side * tau / 4
        incoming_wall_origin = radius * Vector((sin(incoming_angle), -cos(incoming_angle)))
        incoming_last_cut = 12.5 if incoming_side == 0 else 8.5
        add_module("Corner junction", [footing(corner_origin), *tower(corner_origin, detailed=True),
                   wall(incoming_last_cut, radius - tower_joint, incoming_angle,
                        tuple(incoming_wall_origin), "Incoming corner walk", detailed=True),
                   wall(-radius + tower_joint, first_cut, angle, tuple(wall_origin),
                        "Corner wall walk", detailed=True)],
                   -radius - .95, first_cut, center=corner_origin, span=24.5)

        center_start = first_cut
        if side == 0:
            gate_left = gate_center - gate_half_span
            gate_right = gate_center + gate_half_span
            add_module("Gate junction", [
                wall(first_cut, gate_left, angle, tuple(wall_origin), "Gate west walk", detailed=True),
                gate(place(gate_center), gate_half_span),
                wall(gate_right, 3, angle, tuple(wall_origin), "Gate east walk", detailed=True),
            ], first_cut, 3)
            center_start = 3

        tower_origin = place(tower_x)
        add_module("Watch junction", [
            wall(center_start, tower_x - tower_joint, angle, tuple(wall_origin),
                 "Watch left walk", detailed=True),
            footing(tower_origin), *tower(tower_origin, detailed=True),
            wall(tower_x + tower_joint, last_cut, angle, tuple(wall_origin),
                 "Watch right walk", detailed=True),
        ], center_start, last_cut)
    lighting()
    floor.scale = (2, 2, 2)
    aim(0, 0, 72)
    camera.location.z += 1
    bpy.context.view_layer.update()
    metadata = {}
    for key, (_, origin, span, elevation, _) in details.items():
        point = world_to_camera_view(scene, camera, Vector((*origin, 0)))
        metadata[key] = {"x": round(point.x, 8), "y": round(1 - point.y, 8),
                         "span": span, "elevation": elevation}

    assets = art.parent / "assets/castle"
    geometry = [obj for obj in scene.objects if obj.type == "MESH" and obj != floor]
    if not details_only:
        detail_objects = {obj for objects, *_ in details.values() for obj in objects}
        for obj in detail_objects:
            # The main render retains their ground shadows.
            obj.visible_camera = False
        scene.render.resolution_x = scene.render.resolution_y = 4096
        scene.render.use_border = True
        scene.render.border_min_x, scene.render.border_max_x = .105, .895
        scene.render.border_min_y, scene.render.border_max_y = .20, .79
        scene.cycles.samples = 12
        scene.render.filepath = str(assets / "stockade-I-perimeter.png")
        bpy.ops.render.render(write_still=True)

    floor.hide_render = True
    scene.render.use_border = False
    for obj in geometry:
        obj.visible_camera = True
    for key, (objects, origin, span, elevation, resolution) in details.items():
        if corners_only and "corner-junction" not in key:
            continue
        # Render the timber in isolation so intersecting neighbours cannot cast black wedges into it.
        for obj in geometry:
            obj.hide_render = obj not in objects
        aim(*origin, span)
        camera.location.z += elevation - 1
        scene.render.resolution_x = scene.render.resolution_y = resolution
        scene.cycles.samples = 28
        scene.render.filepath = str(assets / f"stockade-I-detail-{key}.png")
        bpy.ops.render.render(write_still=True)
    (assets / "stockade-I-detail.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    options = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "game" in options:
        render_game(details_only="details" in options, corners_only="corners" in options)
    else:
        render_preview()
