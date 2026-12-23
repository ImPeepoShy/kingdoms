"""Building details shared by the castle and its upgrade stages."""
from math import atan, cos, pi, sin, sqrt
from random import choice

from model import box, dark, finish, iron, material, stone, wood

red = material("Oxblood", "972131")
gold = material("Brass", "e7ac49")
slate = [material("Slate", c) for c in ["354459", "465569", "30394c", "4f626e"]]


def flag(x, y, z, size):
    box(dark, x, y, z+size, .075, .075, 2*size)
    box(gold, x, y, z+2*size, .14, .14, .18)
    for i in range(24):
        t = i/24
        wave = sin(8*t)
        height = size*(.88-.46*t)
        box(red, x+size*t*2, y+.14*wave, z+size*(1.46+.085*wave),
            size*.095, .065, height, (0, 0, .45*cos(8*t)))


def banner(x, y, z, w):
    box(gold, x, y, z, w+.25, .12, .09)
    box(red, x, y, z-w, w, .08, 2*w)
    for sign in [-1, 1]:
        box(gold, x+sign*w*.44, y-.05, z-w, .04, .03, 2*w)
    box(gold, x, y-.05, z-w, w*.5, .04, w*.5, (0, pi/4, 0))


def portal(x, y, radius, height):
    for i in range(16):
        dx = (i-7.5)*radius/8
        top = height + sqrt(radius**2 - dx**2)
        box(wood if i%3 else dark, x+dx, y, top/2, radius/8, .14, top)
    for side in [-1, 1]:
        for i in range(5):
            box(stone[1], x+side*(radius+.15), y, height*(i+.5)/5, .3, .46, height/5)
        for level in [.25, .82]:
            box(iron, x+side*radius*.54, y-.1, height*level, radius*.9, .09, .12)
        box(gold, x+side*.16, y-.15, height*.55, .11, .1, .14)
    for i in range(15):
        angle = pi*(i+.5)/15
        box(stone[i%3], x+(radius+.15)*cos(angle), y, height+(radius+.15)*sin(angle),
            .36, .5, (radius+.3)*pi/15, (0, -angle, 0))


def tower(x, y, width, rows, standard=False):
    for i in range(rows):
        span = width + max(0, 4-i)*.09
        for j in range(4):
            offset = span*((j+.5)/4-.5)
            box(choice(stone), x+offset, y-span/2+.18, .34*i+.17, span/4, .36, .34)
            # The front course already fills the shared corner.
            side_length = (span-.36)/4
            box(choice(stone), x+span/2-.18, y-span/2+.36+(j+.5)*side_length,
                .34*i+.17, .36, side_length, .34)
        box(stone[0], x-.18, y+.18, .34*i+.17, span-.36, span-.36, .34)
    z = rows*.34
    for level in [.39, .79]:
        box(iron, x, y-width/2-.025, level*z, .17, .08, .68)
        box(iron, x+width/2+.025, y, level*z, .08, .17, .68)
    for level, extra in [(z*.56, .14), (z, .25), (z+.2, .54)]:
        box(stone[1], x, y, level, width+extra, width+extra, .21)
    box(dark, x, y, z+.31, width, width, .06)
    span = width+.1
    count = 4 if width > 3 else 2
    for side in [-1, 1]:
        for i in range(count):
            offset = (i/count-.5)*span
            for u, v in [(offset, span/2), (span/2, -offset)]:
                box(stone[2], x+side*u, y+side*v, z+.64, .54, .54, .68)
                box(stone[1], x+side*u, y+side*v, z+1, .62, .62, .12)
    if standard:
        flag(x, y, z+.3, 1.55)


def roof(x, y, width, depth, base, rise, palette):
    pitch = atan(2*rise/depth)
    length = sqrt((depth/2)**2 + rise**2)
    for i in range(14):
        box(wood, x, y, base+rise*(i+.5)/14, width-.36, depth*(14-i)/14, rise/14)
    for side in [-1,1]:
        box(dark, x, y+side*depth/4, base+rise/2, width, length, .13, (-side*pitch,0,0))
        cols = round(width/.29)
        for i in range(8):
            t = (i+.5)/8
            for j in range(cols):
                box(choice(palette), x+width*((j+.5)/cols-.5), y+side*t*depth/2,
                    base+rise*(1-t)+.14, width/cols-.005, length/8+.025, .078,
                    (-side*(pitch-.1),0,0))
    box(palette[1], x, y, base+rise+.16, width+.06, .23, .14)


def stone_fortress(x0, y0):
    for i in range(13):
        for j in range(8):
            box(choice(stone), (j-3.5)*.62, 0, .17+i*.34, .62, 4.1, .34)
    roof(0,.15,4.98,4.33,4.42,1.8,slate)
    tower(-1.96,1.85,1.95,19,True)
    tower(1.96,1.85,1.95,18)
    for x in [-1.95,1.95]:
        tower(x,-1.88,1.65,12)
        banner(x,-2.77,3.8,.84)
    for y in [-.55,.55]:
        box(iron,2.5,y,3.26,.08,.32,1.14)
    portal(0,-2.16,.83,1.72)
    banner(0,-2.17,4.35,.72)
    for i in range(3):
        box(stone[1],0,-2.79+.2*i,.08+i*.16,2.19,.47,.16)
    return finish("keep", x0, y0, .015)
