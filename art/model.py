"""Shared Cycles setup, materials and mesh builder."""
from math import asin, atan, pi

from random import choice, seed, uniform

import bpy
from mathutils import Euler, Vector

seed(405)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 8
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 1024
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (.46, .52, .61)
bpy.ops.object.light_add(type="SUN")
sun = bpy.context.object
sun.data.energy = 3.4
sun.data.color = (1, .85, .65)
sun.data.angle = .13
sun.rotation_euler = Vector((.72, .24, -1)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.mesh.primitive_plane_add(size=70)
floor = bpy.context.object
floor.name = "Shadow catcher"
floor.is_shadow_catcher = True
bpy.ops.object.camera_add()
camera = scene.camera = bpy.context.object
camera.data.type = "ORTHO"
camera.rotation_euler = (pi / 2 - asin(.66), 0, pi / 4)


def aim(x, y, scale):
    camera.data.ortho_scale = scale
    camera.location = Vector((x, y, 1)) + camera.rotation_euler.to_matrix() @ Vector((0, 0, 30))


def material(name, color):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .86
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 7
    noise.inputs["Detail"].default_value = 4
    links.new(nodes.new("ShaderNodeTexCoord").outputs["Object"], noise.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    rgb = [pow(c / 255, 2.2) for c in bytes.fromhex(color)]
    mat.diffuse_color = (*rgb, 1)
    for stop, factor in zip(ramp.color_ramp.elements, (.42, 1.55)):
        stop.color = (*[c * factor for c in rgb], 1)
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs[0], shader.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .26
    bump.inputs["Distance"].default_value = .035
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs[0], shader.inputs["Normal"])
    return mat


stone = [material("Limestone", c) for c in ["888378", "a49a87", "928e84", "756f68", "aba494"]]
tiles = [material("Clay", c) for c in ["994428", "ad5230", "783421", "b45b34", "8b3926"]]
grain = [material("Rye", c) for c in ["d6a343", "ebb954", "ab7326", "facf70"]]
wood = material("Oak", "724526")
dark = material("Heartwood", "432918")
iron = material("Iron", "262323")
plaster = material("Lime", "e2c690")
soil = material("Loam", "533521")
straw = material("Stubble", "ac762a")
glass = material("Amber", "e29438")
vertices, faces, surfaces = [], [], []


def box(mat, x, y, z, w, d, h, rotation=(0, 0, 0)):
    start = len(vertices)
    center = Vector((x, y, z))
    matrix = Euler(rotation).to_matrix()
    for k in (-1, 1):
        for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
            vertices.append(center + matrix @ Vector((i*w/2, j*d/2, k*h/2)))
    for face in [(3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)]:
        faces.append(tuple(start + n for n in face))
        surfaces.append(mat)


def finish(name, x, y, bevel):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    materials = list(dict.fromkeys(surfaces))
    for mat in materials:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index", [materials.index(m) for m in surfaces])
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = (x, y, 0)
    if bevel:
        edges = obj.modifiers.new("Worn edges", "BEVEL")
        edges.width = bevel
        edges.use_clamp_overlap = False
    vertices.clear()
    faces.clear()
    surfaces.clear()
    return obj


def masonry(length, depth, rows, height):
    for row in range(rows):
        left = -length / 2
        while left < length / 2:
            width = uniform(.42, .85)
            if left + width > length / 2 - .25:
                width = length / 2 - left
            box(choice(stone), left + width/2, 0, (row+.5)*height,
                width, depth + uniform(0, .055), height)
            left += width


def farmhouse(x0, y0):
    masonry(3.2, 2.8, 2, .24)
    box(plaster, 0, 0, 1.35, 3.08, 2.7, 1.78)
    for z in [.53, 2.17]:
        box(dark, 0, 0, z, 3.26, 2.86, .15)
    for x in [-1.53, -.53, .53, 1.53]:
        for y in [-1.36, 1.36]:
            box(wood, x, y, 1.35, .15, .16, 1.75)
    for y in [-.48, .48]:
        box(wood, 1.55, y, 1.35, .15, .14, 1.75)
    for x in [-1.03, 1.03]:
        box(dark, x, -1.385, 1.41, .7, .09, .89)
        box(glass, x, -1.44, 1.41, .55, .045, .72)
        box(wood, x, -1.49, 1.41, .06, .05, .75)
        box(wood, x, -1.49, 1.41, .6, .05, .06)
        box(wood, x, -1.47, .95, .82, .22, .09)
    box(dark, 0, -1.42, 1.15, .94, .12, 1.85)
    for i in range(5):
        box(wood, (i-2)*.154, -1.51, 1.13, .15, .06, 1.67)
    for z in [.58, 1.66]:
        box(iron, -.15, -1.55, z, .5, .04, .07)
    for i in range(2):
        box(stone[1], 0, -1.83 + .18*i, .08+i*.16, 1.18, .42, .16)
    for i in range(12):
        box(plaster, 0, 0, 2.25 + .102*i, 3.08, 2.72 - .22*i, .11)
    box(wood, 1.56, 0, 2.87, .14, .14, 1.4)
    pitch = atan(.89)
    for side in [-1, 1]:
        rotation = (-side*pitch, 0, 0)
        box(dark, 0, side*.84, 2.79, 3.72, 2.27, .16, rotation)
        for row in range(10):
            offset = .085 + .17*row
            for col in range(16):
                box(choice(tiles), (col-7.5)*.232, side*offset, 3.71-offset*.89,
                    .23, .257, .084, (-side*(pitch-.09), 0, 0))
        box(wood, 1.87, side*.84, 2.85, .12, 2.35, .19, rotation)
    for i in range(12):
        box(tiles[1], (i-5.5)*.32, 0, 3.75, .32, .24, .16)
    for i in range(7):
        box(choice(stone), -1.04, .67, 3.1+i*.16, .45, .43, .16)
    box(stone[3], -1.04, .67, 4.18, .56, .54, .13)
    box(iron, -1.04, .67, 4.25, .31, .3, .02)
    for i in range(7):
        box(wood, 1.8, (i-3)*.33, .29, .34, .31, .58, (0, .07, uniform(-.05,.05)))
    for z in [.13, .43]:
        box(dark, 1.99, 0, z, .08, 2.38, .08)
    return finish("farmhouse", x0, y0, .012)

