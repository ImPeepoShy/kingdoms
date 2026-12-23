"""Model the woodland and render both field orientations with fixed lighting."""
import sys
from math import cos, pi, sin, tau
from pathlib import Path
from random import choice, uniform

import bmesh
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
from crops import grain_plot
from model import (aim, camera, faces, finish, floor, material, scene, stone, surfaces, vertices)

output = root / "assets" / "landscape"
output.mkdir(exist_ok=True)
bark = material("Furrowed bark", "60462e")
birch_bark = material("Birch bark", "a69e88")
moss = material("Moss", "777746")
oak_leaf = [material("Oak leaves", c) for c in ["3d4d28", "546639", "647441", "758044"]]
birch_leaf = [material("Birch leaves", c) for c in ["65703b", "7f8344", "919247", "a09c52"]]
needles = [material("Pine needles", c) for c in ["303f31", "404f37", "4f6140", "60724a"]]
spruce_needles = [material("Spruce needles", c) for c in ["2e4439", "3e5846", "4c6351", "5a7155"]]

bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
bm.verts.index_update()
sphere_vertices = [(v.co.x, v.co.y, v.co.z) for v in bm.verts]
sphere_faces = [tuple(v.index for v in face.verts) for face in bm.faces]
bm.free()


def clump(center, size, palette, angle=0):
    start = len(vertices)
    cx, cy, cz = center
    width, length, height = size
    eye = cos(angle)
    across = sin(angle)
    for vx, vy, vz in sphere_vertices:
        roughness = uniform(.86, 1.14)
        x, y = vx * width * roughness, vy * length * roughness
        vertices.append((cx + x*eye - y*across, cy + x*across + y*eye,
                         cz + vz*height*roughness))
    color = choice(palette)
    for face in sphere_faces:
        faces.append(tuple(index + start for index in face))
        surfaces.append(color)


def limb(base, top, start_radius, end_radius, surface):
    base, top = Vector(base), Vector(top)
    axis = (top - base).normalized()
    sideways = axis.cross(Vector((1, 0, 0))).normalized()
    other = axis.cross(sideways)
    start = len(vertices)
    sections = 7
    for point, radius in [(base, start_radius), (top, end_radius)]:
        for i in range(sections):
            angle = i * tau / sections
            vertices.append(point + (sideways*cos(angle) + other*sin(angle))*radius)
    for i in range(sections):
        nxt = (i+1) % sections
        faces.append(tuple(start + j for j in (i, nxt, nxt+sections, i+sections)))
        surfaces.append(surface)
    faces.append(tuple(start+i for i in reversed(range(sections))))
    faces.append(tuple(start+sections+i for i in range(sections)))
    surfaces.extend((surface, surface))


def deciduous(name, x, height, spread, trunk, foliage):
    fork = (.12, -.18, height*.46)
    limb((0,0,-.12), fork, .23, .15, trunk)
    limb(fork, (-.17,.2,height*.87), .15, .036, trunk)
    for i in range(5):
        angle = i*tau/5 + uniform(-.3,.3)
        limb((0,0,.36), (.58*cos(angle),.58*sin(angle),.02), .14, .02, trunk)
    for i in range(8):
        angle = i*2.4
        reach = spread*uniform(.47,.91)
        cx, cy = cos(angle)*reach, sin(angle)*reach
        cz = height*uniform(.64,.91)
        base = (fork[0], fork[1], height*uniform(.4,.6))
        limb(base, (cx, cy, cz), .096, .022, trunk)
        for j in range(3):
            direction = angle+j*2
            twig = (cx+.5*cos(direction), cy+.5*sin(direction), cz+uniform(.12,.48))
            limb((cx*.77, cy*.77, cz-.28), twig, .034, .012, trunk)
            sx = spread*uniform(.30,.47)
            clump(twig, (sx,sx*.85,sx*.66), foliage, direction)
            for k in range(4):
                cluster = (twig[0]+uniform(-sx*.67,sx*.67), twig[1]+uniform(-sx*.58,sx*.58),
                           twig[2]+uniform(-sx*.35,sx*.55))
                clump(cluster, (sx*.46,sx*.37,sx*.35), foliage, angle+k)
    clump((-.17,.2,height*.95), (spread*.48,spread*.41,spread*.36), foliage)
    return finish(name, x, 0, 0)


def conifer(name, x, height, spread, foliage, tiers):
    limb((0,0,-.1), (.05,0,height), .21, .018, bark)
    for i in range(tiers):
        fraction = i/(tiers-1)
        level = height*(.24+.7*fraction)
        reach = spread*(1-.83*fraction)
        for j in range(5):
            angle = j*tau/5+i*.74+uniform(-.17,.17)
            length = reach*uniform(.76,1.13)
            tip = (cos(angle)*length,sin(angle)*length,level-.24*(1-fraction))
            limb((0,0,level+.27), tip, .065*(1-.68*fraction), .012, bark)
            for k in (.42,.69,.92):
                alpha = angle + (.35 if k==.69 else -.22)
                cx, cy = k*length*cos(alpha), k*length*sin(alpha)
                clump((cx,cy,level+.03), (length*.37,length*.2,.2+length*.11),
                      foliage, alpha)
                clump((cx*.95,cy*.95,level+.22), (length*.24,length*.14,.16+length*.12),
                      foliage, alpha)
        clump((0,0,level+.2), (reach*.49,reach*.48,.30+reach*.11), foliage)
    clump((.05,0,height), (.26,.27,.54), foliage)
    return finish(name, x, 0, 0)


oak = deciduous("oak", -11, 5.2, 1.96, bark, oak_leaf)
birch = deciduous("birch", -5, 6.1, 1.52, birch_bark, birch_leaf)
pine = conifer("pine", 1, 5.83, 1.62, needles, 7)
spruce = conifer("spruce", 7, 6.85, 1.91, spruce_needles, 10)
for i in range(11):
    angle = i*2.4
    reach = uniform(.12,1.11)
    x, y, z = reach*cos(angle), reach*sin(angle), uniform(.25,.78)
    limb((0,0,.01), (x,y,z), .038, .012, bark)
    clump((x,y,z), (uniform(.32,.54),.31,.24), oak_leaf, angle)
    clump((x+.16,y,z+.10), (.24,.21,.19), oak_leaf, angle)
brush = finish("brush", 12, 0, 0)
for x, y, scale in [(0,0,1.04),(-.83,.24,.47),(.75,-.53,.39),(.51,.68,.27)]:
    clump((x,y,scale*.33), (scale,scale*.75,scale*.62), stone)
    clump((x-.1,y+.14,scale*.68), (scale*.50,scale*.42,scale*.2), [moss])
rocks = finish("rocks", 15, 0, 0)
woods = [oak, birch, pine, spruce, brush, rocks]

field = grain_plot(-6,-9)
stubble = grain_plot(0,-9,4)
fallow = grain_plot(6,-9,0)
field.name = "Wheat"
stubble.name = "Partly harvested wheat"
fallow.name = "Stubble"
aim(0,-3,40)
camera.location.z += 2
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root / "art" / "landscape.blend"))


def render(obj, name, span, elevation):
    for mesh in [*woods, field, stubble, fallow]:
        mesh.hide_render = mesh != obj
    aim(obj.location.x,obj.location.y,span)
    camera.location.z += elevation - 1
    scene.render.resolution_x = scene.render.resolution_y = 1024
    scene.render.filepath = str(output / (name + ".png"))
    bpy.ops.render.render(write_still=True)


for tree in woods:
    render(tree, tree.name, 16, 3.8)
# Rotate the geometry so both sides keep the same direction of light.
for plot, name in [(field,"wheat"), (stubble,"stubble"), (fallow,"fallow")]:
    if plot != field:
        render(plot, name + "-west", 12, 1)
    plot.rotation_euler.z = pi/2
    render(plot, name + "-east", 12, 1)
