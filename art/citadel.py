"""Model a square keep and render it against the twelve-cell building plot."""
import sys
from math import atan, cos, pi, sin, sqrt
from mathutils import Vector
from pathlib import Path
from random import choice, uniform

import bpy


root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
from architecture import gold, red
from model import (aim, box, camera, faces, finish, floor, iron,
                   material, scene, surfaces, vertices, sun)

def painted_material(name, shadow, main, light, stroke_scale):
    mat = material(name, main)
    graph = mat.node_tree
    noise = graph.nodes.get("Noise Texture")
    noise.inputs["Scale"].default_value = 4.1
    noise.inputs["Detail"].default_value = 1.7
    stretch = graph.nodes.new("ShaderNodeVectorMath")
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = stroke_scale
    graph.links.new(graph.nodes.get("Texture Coordinate").outputs["Object"], stretch.inputs[0])
    graph.links.new(stretch.outputs[0], noise.inputs["Vector"])
    ramp = graph.nodes.get("Color Ramp").color_ramp
    ramp.interpolation = 'EASE'
    for stop, position, color in [(ramp.elements[0],.27,shadow), (ramp.elements[1],.76,light),
                                  (ramp.elements.new(.51),.51,main)]:
        stop.position = position
        stop.color = (*(pow(channel/255,2.2) for channel in bytes.fromhex(color)),1)
    graph.nodes.get("Bump").inputs["Strength"].default_value = .10
    graph.nodes.get("Bump").inputs["Distance"].default_value = .021
    return mat


stone = [
    painted_material("Blue limestone","424b4b","787a72","aba699",(1.1,1.1,2.8)),
    painted_material("Warm limestone","494a4d","817d77","aca89d",(1.1,1.1,2.8)),
    painted_material("Grey limestone","44494a","787b76","a4aaa2",(1.1,1.1,2.8)),
    painted_material("Ochre limestone","535256","908c81","b8b2a3",(1.1,1.1,2.8)),
]
edge = painted_material("Worn pale quoins","736f67","bcb49f","e7dbb9",(1,1,2.8))
plinth = [
    painted_material("Weathered foundation","394146","646965","939381",(1,1,2.5)),
    painted_material("Weathered sandstone","4b463d","787565","9f9981",(1,1,2.5)),
]
deck = painted_material("Paving stone","454844","757568","989885",(1,1,1))
slate = [
    painted_material("Storm slate","233747","304d60","516a77",(2.8,2.8,.85)),
    painted_material("Blue slate","283e49","365361","5a7380",(2.8,2.8,.85)),
    painted_material("Dark slate","213040","2b3d4d","485d6c",(2.8,2.8,.85)),
]
steel = painted_material("Blued steel","162231","344351","647788",(2.3,2.3,.8))
lead = painted_material("Lead flashing","455564","788994","a7b3b0",(1,1,1))
inlay = painted_material("Polished basalt","1d2730","303e47","50616c",(1,1,1))
for metal in (steel, lead, gold):
    shader = metal.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = .58
    shader.inputs["Roughness"].default_value = .39

# Light grazes the stonework on the gallery side, with a cool skylight in the court.
sun.rotation_euler = Vector((.24, .91, -1.3)).to_track_quat("-Z", "Y").to_euler()
sun.data.angle = .18
scene.world.color = (.54, .62, .76)


def stones(length, row):
    count = max(2, round(length / .46))
    joints = [-length/2]
    for i in range(1, count):
        stagger = .3 if row % 2 else -.13
        joints.append(-length/2 + length*(i+stagger+uniform(-.1,.1))/count)
    joints.append(length/2)
    for left, right in zip(joints, joints[1:]):
        yield (left+right)/2, right-left-.009


def stone_block(x, y, z, width, depth, rows, course, palette=stone):
    inset = .18
    box(palette[0], x, y, z+rows*course/2,
        width-inset*1.1, depth-inset*1.1, rows*course-.042)
    for row in range(rows):
        height = z+(row+.5)*course
        for offset, span in stones(width, row):
            brick = edge if abs(offset)+span/2 > width/2-.025 and row % 3 != 1 else choice(palette)
            for side in (-1, 1):
                box(brick, x+offset, y+side*(depth-inset)/2, height,
                    span, inset, course)
        for offset, span in stones(depth-2*inset, row):
            for side in (-1, 1):
                box(choice(palette), x+side*(width-inset)/2, y+offset, height,
                    inset, span, course)


def walkway(x, y, z, width, depth):
    box(deck, x, y, z-.055, width, depth, .11)
    for i in range(4):
        for j in range(4):
            box(choice(stone), x+width*((i+.5)/4-.5), y+depth*((j+.5)/4-.5),
                z+.015, width/4-.013, depth/4-.013, .045)


def battlements(x, y, z, width, depth):
    walkway(x, y, z, width, depth)
    thickness = .24
    for side in (-1, 1):
        for length, cross, across in [(width, depth, True), (depth-2*thickness, width, False)]:
            count = max(2, round(length/.72))
            cross_pos = side*(cross-thickness)/2
            for i in range(count):
                pos = length*((i+.5)/count-.5)
                mid_x, mid_y = (x+pos, y+cross_pos) if across else (x+cross_pos, y+pos)
                w, d = (length/count, thickness) if across else (thickness, length/count)
                box(stone[1], mid_x, mid_y, z+.12, w-.006, d, .23)
                tooth_width = w*.64 if across else w+.035
                tooth_depth = d+.035 if across else d*.64
                box(stone[1], mid_x, mid_y, z+.405, tooth_width, tooth_depth, .36)
                box(edge, mid_x, mid_y, z+.611, tooth_width+.043, tooth_depth+.043, .055)



def hip_roof(x, y, z, width, depth, rise, turn=False, palette=slate, trim=lead):
    """Clipped slate courses meet at a short lead-capped ridge."""
    assert width >= depth
    first = len(vertices)
    half = depth/2
    box(inlay, x, y, z-.085, width-.04, depth-.04, .18)
    box(trim, x, y, z-.01, width+.035, depth+.035, .064)
    rows = max(4, round(half/.19))
    for side in (-1,1):
        for row in range(rows):
            a, b = half*row/rows, half*(row+1)/rows
            low, high = z+rise*a/half, z+rise*b/half
            for across, length, transverse in ((True,width,depth),(False,depth,width)):
                # Clip the last tile of each row against the hips.
                for offset, span in stones(length-2*a,row):
                    l, r = offset-span/2, offset+span/2
                    limit = length/2-b
                    top_l, top_r = max(-limit,min(l,limit)), max(-limit,min(r,limit))
                    points = [(l,a,low),(r,a,low),(top_r,b,high),(top_l,b,high)]
                    if top_l == top_r:
                        points.pop()
                    start = len(vertices)
                    n = len(points)
                    for h in (-.049,.066+uniform(0,.012)):
                        for u,v,w in points:
                            t = side*(transverse/2-v)
                            vertices.append((x+u,y+t,w+h) if across else (x+t,y+u,w+h))
                    indices = list(range(n))
                    if (side > 0) == across:
                        indices.reverse()
                    tile = choice(palette)
                    for ring in [indices[::-1], [n+i for i in indices]] + [
                        [i,j,j+n,i+n] for i,j in zip(indices, indices[1:]+indices[:1])
                    ]:
                        faces.append(tuple(start+i for i in ring))
                        surfaces.append(tile)
        for end in (-1,1):
            box(trim, x+end*(width/2-half/2), y+side*half/2, z+rise/2+.088,
                sqrt(2*half**2+rise**2)+.055,.10,.075,
                (0,atan(rise/(half*sqrt(2))),atan(side*end)+(pi if end<0 else 0)))
    box(trim,x,y,z+rise+.09,width-depth+.14,.14,.12)
    if turn:
        for i in range(first,len(vertices)):
            px,py,pz = vertices[i]
            vertices[i] = (x+y-py, y+px-x, pz)


def facing(x, y, side, build, *args):
    """Reuse stone details on both exposed elevations of the rotated building."""
    first = len(vertices)
    build(*args)
    for i in range(first,len(vertices)):
        u,v,z = vertices[i]
        vertices[i] = (x+v,y-u,z) if side else (x+u,y+v,z)


def lancet(z, w=.24, h=.8):
    box(iron,0,-.013,z,w,.049,h)
    box(iron,0,-.013,z+h/2,w*.705,.047,w*.705,(0,pi/4,0))
    for sign in (-1,1):
        box(edge,sign*(w/2+.043),-.033,z,.074,.11,h+.036)
        box(edge,sign*(w/4+.018),-.041,z+(h+w/2)/2,.087,.126,w*.77,(0,-sign*pi/4,0))
    box(edge,0,-.069,z-h/2,w+.31,.194,.084)
    if w>.28:
        box(lead,0,-.055,z,.042,.08,h)


def standard(z, width, length):
    box(gold,0,-.138,z,width+.23,.097,.083)
    for u,mat in [(0,red),(-.427,gold),(.427,gold)]:
        w = width if u == 0 else .035
        box(mat,u*width,-.157 if u == 0 else -.193,z-length/2,w,.054,length)
    box(gold,0,-.204,z-length*.42,width*.46,.038,width*.46,(0,pi/4,0))
    box(red,0,-.229,z-length*.42,width*.25,.022,width*.25,(0,pi/4,0))


def pier(bottom, height, w):
    box(stone[2],0,-.095,bottom+height/2,w,.29,height)
    box(plinth[0],0,-.15,bottom+.32,w+.155,.41,.64)
    box(edge,0,-.15,bottom+.68,w+.17,.43,.115)
    box(edge,0,-.108,bottom+height-.13,w+.09,.38,.18)
    box(edge,0,-.183,bottom+height*.56,w+.054,.21,.095)


def pennant(x, y, z):
    box(steel, x, y, z+.69, .058, .058, 1.38)
    box(gold, x, y, z+1.4, .103, .103, .10)
    start = len(vertices)
    columns = 25
    for i in range(columns):
        t = i/(columns-1)
        ripple = .14*t*sin(t*9)
        top = z+1.3-.22*t+.075*sin(t*5)
        vertices.extend([(x+1.82*t, y+ripple, top-.58+.41*t), (x+1.82*t, y+ripple, top)])
        if i:
            left = start+2*(i-1)
            faces.append((left,left+2,left+3,left+1))
            surfaces.append(red)


def crown(x,y,z,w,d):
    """Project the parapet out over stepped stone machicolations."""
    box(inlay,x,y,z-.43,w+.14,d+.14,.26)
    for sign in (-1,1):
        for along,length,cross in [(True,w,d),(False,d,w)]:
            count = round((length+.4)/.66)
            for i in range(count):
                u = (length+.4)*((i+.5)/count-.5)
                for j in range(3):
                    v = sign*(cross/2+.065+j*.058)
                    dx,dy = (u,v) if along else (v,u)
                    box(stone[1] if j<2 else edge,x+dx,y+dy,z-.5+j*.122,.225,.225,.137)
    box(edge,x,y,z-.136,w+.59,d+.59,.15)
    box(steel,x,y,z-.035,w+.64,d+.64,.075)
    battlements(x,y,z+.05,w+.55,d+.55)


def tower(x,y,w,d,top,primary):
    shoulder = top-3.63
    stone_block(x,y,.23,w+.42,d+.42,4,.236,plinth)
    stone_block(x,y,1.174,w+.22,d+.22,25,(shoulder-1.174)/25)
    box(edge,x,y,shoulder-.19,w+.39,d+.39,.165)
    box(steel,x,y,shoulder-.034,w+.45,d+.45,.133)
    stone_block(x,y,shoulder,w,d,15,(top-shoulder)/15)
    box(edge,x,y,top-1.922,w+.14,d+.14,.099)
    for side in (False,True):
        length = d if side else w
        for sign in (-1,1):
            u = sign*(length/2-.155)
            fx,fy = (x-w/2,y+u) if side else (x+u,y-d/2)
            facing(fx,fy,side,pier,shoulder,3.15,.252)
            facing(fx-.11*side,fy-.11*(not side),side,pier,1.16,shoulder-1.37,.31)
            if primary and not side:
                for z in (4.91,6.04):
                    facing(x+sign*w*.225,y-d/2-.11,False,lancet,z,.16,.61)
            elif not primary and side:
                facing(x-w/2-.11,y+sign*d*.225,True,lancet,5.48,.14,.42)
        for u in (-.225,0,.225):
            fx,fy = (x-w/2,y+u*d) if side else (x+u*w,y-d/2)
            facing(fx,fy,side,lancet,top-1.36,.33 if primary else .245,.79)
            # The inward elevations meet the slate roof below the upper windows.
            if side == primary:
                continue
            if u:
                facing(fx,fy,side,lancet,top-2.85,.16,.57)
            else:
                facing(fx,fy,side,standard,top-1.98,.72 if primary else .56,1.35)
    crown(x,y,top,w,d)
    if primary:
        stone_block(x+.24,y+.28,top+.08,1.51,1.46,2,.19)
        hip_roof(x+.24,y+.28,top+.49,1.87,1.82,.73)
    pennant(x+.24,y+.28,top+(1.16 if primary else .03))


def portal(radius,spring,base,door=steel):
    # Recessed double gate of dark steel with a radial stone arch.
    for i in range(12):
        dx = ((i+.5)/12-.5)*2*radius
        h = spring+sqrt(radius**2-dx**2)
        box(door,dx,-.055,base+h/2,2*radius/12,.106,h)
    for sign in (-1,1):
        for row in range(6):
            box(edge,sign*(radius+.118),-.12,base+spring*(row+.5)/6,.23,.385,spring/6)
        for z in [.21,spring*.8,spring+.035]:
            box(iron,sign*radius*.5,-.137,base+z,radius-.028,.078,.093)
            for t in (.23,.81):
                box(gold,sign*t*radius,-.183,base+z,.048,.045,.048)
        box(gold,sign*.138,-.18,base+spring*.57,.094,.069,.129)
    box(iron,0,-.106,base+(spring+radius)/2,.041,.046,spring+radius)
    for i in range(13):
        theta = pi*(i+.5)/13
        ring = radius+.11
        box(edge if i%2==0 else stone[3],ring*cos(theta),-.13,base+spring+ring*sin(theta),
            .4 if i==6 else .254,.46 if i==6 else .39,ring*pi/13-.01,(0,-theta,0))


def build_crown():
    # One continuous raised foundation. The inset forecourt opens towards -Y.
    stone_block(0,0,0,11.58,11.54,2,.115,plinth)
    box(deck,0,0,.232,11.47,11.47,.05)
    for row in range(12):
        for col in range(12):
            x,y = -3.64+col*.54,-5.43+row*.54
            box(choice(stone),x,y,.267,.532,.532,.055)
    for sign in (-1,1):
        box(inlay,-.68+sign*2.83,-3.04,.296,.113,4.84,.035)
        box(inlay,-.68,-3.04+sign*2.4,.296,5.73,.112,.035)
    # Set an eight-pointed compass in the paving, flush with the approach.
    cx,cy = -.68,-4.12
    for mat,span,height in [(inlay,1.69,.303),(edge,1.53,.314),(inlay,1.39,.325)]:
        box(mat,cx,cy,height,span,span,.021,(0,0,pi/4))
    for i in range(8):
        a = i*pi/4
        for sign in (-1,1):
            start = len(vertices)
            for u,v in [(0,0),(.86 if i%2==0 else .54,0),(.245,.159*sign)]:
                vertices.append((cx+u*cos(a)-v*sin(a),cy+u*sin(a)+v*cos(a),.34))
            faces.append((start,start+1,start+2) if sign>0 else (start,start+2,start+1))
            surfaces.append(edge if sign>0 else gold)
    for i in range(2):
        box(stone[2],cx,-5.86+i*.162,.054+i*.075,3.29,.166,.11+i*.045)
    base = finish("Limestone court and compass inlay",0,0,.009)

    # The rear pair share the high hall, with the larger keep on the right.
    tower(3.69,.03,3.29,3.35,10.72,True)
    keep = finish("Crown keep and armoured parapet",0,0,.014)
    tower(-.91,4.05,2.49,2.46,9.78,False)
    watch = finish("Rear watchtower",0,0,.013)

    stone_block(1.70,2.32,.24,7.13,5.72,27,.237)
    box(edge,1.70,2.32,5.06,7.27,5.86,.159)
    box(inlay,1.70,2.32,6.42,7.38,5.95,.265)
    for u in [1.32,2.17]:
        facing(-1.865,u,True,lancet,5.63,.32,.72)
    hip_roof(1.7,2.32,6.66,7.54,6.11,2.28)
    hall = finish("Raised great hall between towers",0,0,.012)

    # The stair ends at the edge of the open square, clear of the inlay.
    stone_block(cx,-.43,.263,4.24,2.29,18,.24)
    box(edge,cx,-.43,4.43,4.38,2.45,.125)
    hip_roof(cx,-.21,4.62,4.68,3.26,1.74)
    facing(cx,-1.575,False,portal,.82,1.29,1.01)
    for sign in (-1,1):
        facing(cx+sign*1.854,-1.575,False,pier,.27,4.08,.379)
        facing(cx+sign*1.377,-1.575,False,standard,4.17,.392,1.42)
        for z in [1.71,2.29]:
            facing(cx+sign*1.367,-1.575,False,lancet,z,.13,.286)
    for i in range(6):
        height = .12*(i+1)
        y = -2.72+i*.211
        box(stone[2],cx,y,.29+height/2,2.37,.217,height)
        box(edge,cx,y-.061,.277+height,2.37,.134,.057)
        for sign in (-1,1):
            box(plinth[1],cx+sign*1.31,y,.394+height/2,.253,.22,height+.21)
            box(edge,cx+sign*1.31,y,.521+height,.29,.232,.065)
    entrance = finish("Steel doors and ceremonial stair",0,0,.012)

    # Lower side ranges frame the court without an outer ring wall.
    stone_block(-3.65,2.91,.236,3.66,5.25,18,.227)
    box(edge,-3.71,2.91,3.04,3.68,5.39,.13)
    for y in [1.43,2.44,3.45,4.46]:
        facing(-5.48,y,True,lancet,3.55,.29,.69)
        facing(-5.48,y,True,lancet,2.14,.175,.84)
    for y in [1.94,2.95,3.96,5.14]:
        facing(-5.48,y,True,pier,.237,2.76,.29)
    hip_roof(-3.65,2.91,4.38,5.67,4.05,1.46,True)

    stone_block(-4.52,-1.69,.246,2.01,5.44,12,.213)
    box(edge,-4.52,-1.69,2.72,2.17,5.59,.136)
    for i in range(5):
        y = -3.74+i*1.016
        facing(-5.525,y,True,lancet,1.8,.363,.932)
    for i in range(6):
        facing(-5.525,-4.248+i*1.016,True,pier,.247,2.43,.265)
    facing(-4.52,-4.41,False,portal,.513,1.14,.268)
    hip_roof(-4.52,-1.60,2.91,6.04,2.36,1.04,True)
    for i in range(3):
        for j in range(4):
            box(choice(stone),-5.48+j*.45,-5.455+i*.41,.267,.441,.401,.055)
    guardroom = finish("West gallery and guard chambers",0,0,.011)

    stone_block(3.88,-3.21,.24,3.05,4.21,14,.217)
    box(edge,3.88,-3.21,2.88,3.19,4.35,.116)
    for x in [2.67,3.88,5.09]:
        facing(x,-5.315,False,pier,.25,2.61,.305)
    for x in [3.26,4.49]:
        facing(x,-5.315,False,lancet,1.88,.386,.965)
    for y in [-4.84,-3.74,-2.64]:
        facing(2.355,y,True,lancet,1.84,.32,.93)
    hip_roof(3.88,-3.29,3.33,4.44,3.41,1.14,True)
    armory = finish("East armoury",0,0,.011)
    return [base,keep,watch,hall,guardroom,armory,entrance]


def export_keep(model, name, samples=16):
    assert set(model) == {obj for obj in scene.objects if obj.type == "MESH" and obj != floor}
    bpy.context.view_layer.update()
    for obj in model:
        # Rotate the building, including its foundations, on the square game plot.
        obj.rotation_euler.z = pi/2
    bpy.context.view_layer.update()
    extent = [
        max(abs((obj.matrix_world @ v.co)[axis]) for obj in model for v in obj.data.vertices)
        for axis in (0,1)
    ]
    assert all(value <= 6 for value in extent), extent
    print(f"Maximum extent from plot center: {extent[0]:.3f}, {extent[1]:.3f} cells (limit 6)")

    # The checker lines use the same one-unit cell spacing as Phaser.
    soil = material("Preview meadow", "68623b")
    grid = material("Grid lines", "9e9464")
    plot = material("Plot border", "c9b979")
    preview = bpy.data.collections.new("12 × 12 plot preview")
    scene.collection.children.link(preview)
    floor.data.materials.append(soil)
    for tick in range(-9,10):
        box(grid,tick,0,.002,.013,18.02,.009)
        box(grid,0,tick,.006,18.02,.013,.008)
    for side in [-6,6]:
        box(plot,side,0,.012,.042,12.04,.01)
        box(plot,0,side,.024,12.04,.042,.009)
    guide = finish("One-unit grid and plot border",0,0,0)
    scene.collection.objects.unlink(guide)
    preview.objects.link(guide)

    scene.cycles.samples = samples
    scene.render.resolution_x = scene.render.resolution_y = 1200
    scene.render.film_transparent = False
    floor.is_shadow_catcher = False
    aim(0,0,22.5)
    camera.location.z += 3.17
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(root / "art" / f"citadel-{name}-12x12.blend"))
    scene.render.filepath = str(root / "art" / f"citadel-{name}-12x12-grid.png")
    bpy.ops.render.render(write_still=True)

    # Export at 38 cells per image with the camera targeting z = 5.5.
    guide.hide_render = True
    floor.is_shadow_catcher = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 1024
    aim(0,0,38)
    camera.location.z += 4.5
    scene.render.filepath = str(root / "assets" / "castle" / f"keep-{name}-12x12.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export_keep(build_crown(), "donjon")
