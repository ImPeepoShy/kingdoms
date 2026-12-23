"""Wheat rows, stubble and the fence used by both maps."""
from math import sin
from random import Random

from model import box, finish, grain, soil, straw, wood


def grain_plot(site_x, site_y, ripe_rows=9):
    rng = Random(405)
    box(soil, 0, 0, .03, 4.8, 3.5, .06)
    for row in range(12):
        y = (row-5.5)*.286
        box(soil, 0, y, .085, 4.8, .21, .08)
        for i in range(64):
            for _ in range(3):
                x = (i-31.5)*.074 + rng.uniform(-.033,.033)
                stem_y = y + rng.uniform(-.1,.1)
                height = rng.uniform(.42,.68) if row >= 12 - ripe_rows else rng.uniform(.07,.14)
                tilt = rng.uniform(-.18,.18)
                box(straw, x, stem_y, .11+height/2, .024, .024, height, (0,tilt,0))
                if row >= 12 - ripe_rows:
                    box(rng.choice(grain), x + height*sin(tilt)/2, stem_y, .1+height,
                        .055, .05, .18, (0,tilt+.14,0))
    for x in [-2.4, -1.2, 0, 1.2, 2.4]:
        box(wood, x, -1.83, .34, .115, .12, .68)
    for z in [.2, .48]:
        box(wood, 0, -1.86, z, 4.96, .08, .09)
    return finish('field', site_x, site_y, 0)
