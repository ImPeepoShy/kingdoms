"""Build the five visual stages of the keep and bake the new sprites."""
import sys
from math import cos, pi, sin, tau
from pathlib import Path
from random import choice

import bpy

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
from architecture import banner, flag, gold, portal, roof, slate, stone_fortress, tower
from model import (aim, box, camera, dark, faces, finish, glass, iron, material,
                   plaster, scene, stone, surfaces, tiles, vertices, wood)

output = root / "assets" / "castle"
bark = material("Weathered logs", "624c33")
shingles = [material("Split oak shingles", c) for c in ["674934", "75553b", "8c6947"]]
ashlar = [material("Dressed limestone", c) for c in ["b1aa94", "bdb39e", "a49c89", "c6bcaa"]]
granite = material("Dark granite", "5c5a54")
copper = [material("Patinated copper", c) for c in ["427169", "53827b", "64948b", "3c655f"]]


def hall_courses(x, y, width, depth, rows, course, palette):
    for row in range(rows):
        z = (row+.5)*course
        for column in range(8):
            # Alternating courses have offset seams and the same outside dimensions.
            left = column*width/8
            right = (column+1)*width/8
            offset = width/16 if row % 2 else 0
            bounds = [left, right]
            if offset and column < 7:
                bounds[1] += offset
            if offset and column > 0:
                bounds[0] += offset
            start, end = bounds
            box(choice(palette), x+(start+end-width)/2, y, z, end-start, depth, course)


def timber_door(x, y, width, height):
    box(dark, x, y, height/2, width+.24, .24, height+.18)
    for i in range(7):
        mid = ((i+.5)/7-.5)*width
        box(wood, x+mid, y-.15, height/2, width/7-.009, .09, height)
    for z in [height*.28,height*.78]:
        box(iron,x,y-.22,z,width+.02,.05,.11)


# I. Timber hall, attached lookout and a short palisade.
for i in range(10):
    box(bark if i%3==0 else wood,0,.2,.16+i*.23,4.4,3.8,.22)
for x in [-2.16,2.16]:
    for y in [-1.68,2.08]:
        box(dark,x,y,1.31,.24,.25,2.62)
hall_courses(0,.2,4.6,4.02,2,.19,stone)
roof(0,.2,4.85,4.12,2.54,1.39,shingles)
timber_door(0,-1.79,1.18,1.72)
for x in [-1.29,1.29]:
    box(dark,x,-1.775,1.48,.57,.17,.52)
    box(iron,x,-1.875,1.48,.07,.07,.49)
box(stone[1],0,-2.14,.13,1.4,.61,.26)
for i in range(6):
    x = i*.27-2.67
    box(bark,x,-2.7,.76,.23,.26,1.52+(i%3)*.06)
    box(wood,x,-2.7,1.52,.17,.18,.19,(0,pi/4,0))
for x in [-2.56,-.96]:
    for y in [.49,2.03]:
        box(dark,x,y,1.75,.22,.22,3.5)
box(bark,-1.76,1.26,3.26,1.89,1.82,.33)
roof(-1.76,1.26,2,1.96,3.9,.85,shingles)
flag(1.7,-2.35,.04,.90)
timber = finish("keep-timber", -13, 0, .012)

# II. A stone ground floor with an exposed oak frame and terracotta roof.
hall_courses(0,.1,4.66,3.95,6,.24,stone)
box(plaster,0,.1,2.38,4.45,3.75,1.9)
for z in [1.53,3.22]:
    box(dark,0,.1,z,4.67,3.96,.21)
for y in [-1.88,2.06]:
    for x in [-2.18,-.74,.74,2.18]:
        box(wood,x,y,2.39,.17,.16,1.84)
    for x, direction in [(-1.44,1),(1.44,-1)]:
        box(wood,x,y-.035,2.38,.13,.11,2.12,(0,.62*direction,0))
for y in [-1.16,-.16,.85,1.84]:
    box(wood,2.23,y,2.38,.16,.17,1.85)
for x in [-.42,.42]:
    box(dark,x,-1.88,2.54,.48,.12,.87)
    box(glass,x,-1.95,2.54,.31,.06,.65)
roof(0,.1,5,4.36,3.33,1.56,tiles)
hall_courses(-1.6,.89,1.38,1.43,18,.27,stone)
roof(-1.6,.89,1.71,1.78,4.88,.75,tiles)
timber_door(0,-1.97,1.13,1.53)
banner(0,-2.03,3.68,.46)
box(stone[1],0,-2.36,.16,1.57,.58,.32)
manor = finish("keep-manor", -6.5, 0, .015)

# III. A tall, square donjon with a slate-roofed hall at its foot.
tower(-.78,.53,3.9,17,True)
hall_courses(1.55,-.33,2.4,3.72,10,.29,stone)
roof(1.55,-.33,2.65,4.05,2.92,1.1,slate)
portal(-.83,-1.54,.63,1.55)
box(stone[1],-.83,-1.98,.14,1.75,.58,.28)
banner(-.83,-1.55,5.08,.61)
for z in [4.1,4.85]:
    box(iron,1.2,.12,z,.1,.18,.45)
donjon = finish("keep-donjon", 0, 0, .013)

fortress = stone_fortress(6.5,0)


def spire(x, y, z, radius, height):
    start = len(vertices)
    sides = 8
    for level, scale in [(0,1.0),(.15,.83),(.92,.10),(1,.035)]:
        for i in range(sides):
            angle = tau*i/sides + pi/8
            vertices.append((x+radius*scale*cos(angle), y+radius*scale*sin(angle), z+level*height))
    for band in range(3):
        for i in range(sides):
            base = start+band*sides
            nxt = (i+1)%sides
            faces.append((base+i,base+nxt,base+nxt+sides,base+i+sides))
            surfaces.append(copper[(i+band)%len(copper)])
    box(gold,x,y,z+height+.18,.115,.115,.48)
    box(gold,x,y,z+height+.35,.2,.2,.18,(0,pi/4,0))


# V. Pale ashlar, a tiered keep and two patinated copper spires.
hall_courses(0,0,5.6,5.55,2,.24,[granite])
hall_courses(0,.1,4.9,4.25,17,.32,ashlar)
hall_courses(0,.52,3.0,2.95,23,.32,ashlar)
for z in [1.76,3.55,5.42]:
    box(granite,0,.1,z,5.02,4.36,.11)
roof(0,.1,5.12,4.47,5.44,1.25,slate)
spire(0,.52,7.36,1.77,2.45)
for x in [-2.08,2.08]:
    hall_courses(x,.82,1.54,1.69,23,.29,ashlar)
    for z in [2.4,4.55,6.6]:
        box(granite,x,.82,z,1.67,1.82,.16)
    spire(x,.82,6.7,1.11,2.0)
    box(iron,x,-.045,5.9,.17,.075,.59)
for x in [-2.08,2.08]:
    hall_courses(x,-1.66,1.52,1.55,14,.32,ashlar)
    box(granite,x,-1.66,4.54,1.78,1.81,.16)
    for offset in [-.63,0,.63]:
        box(ashlar[1],x+offset,-2.38,4.79,.36,.33,.41)
    banner(x,-2.49,4.01,.57)
portal(0,-2.08,.89,1.78)
for i in range(4):
    box(ashlar[i],0,-2.81+i*.16,.07+i*.14,2.31,.46,.14)
banner(0,-2.08,4.82,.90)
for x in [-1.28,1.28]:
    for z in [3.1,3.85]:
        box(iron,x,-2.06,z,.28,.09,.56)
flag(0,.52,9.40,1.3)
citadel = finish("keep-citadel", 13, 0, .014)

stages = [timber, manor, donjon, fortress, citadel]
aim(0,0,36)
camera.location.z += 2
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root / "art" / "keep-stages.blend"))

# Keep stage IV on the castle's existing render; export the four new looks.
for keep, span, elevation in [(timber,15,3), (manor,15,3), (donjon,20,4.2), (citadel,25,5.5)]:
    for stage in stages:
        stage.hide_render = stage != keep
    aim(keep.location.x, keep.location.y,span)
    camera.location.z += elevation-1
    scene.render.resolution_x = scene.render.resolution_y = 768 if span == 15 else 1024
    scene.render.filepath = str(output / (keep.name + ".png"))
    bpy.ops.render.render(write_still=True)
