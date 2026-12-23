"""Blender -P art/citadel_stages.py -- 1 (through 4), or -- board for comparison."""
import sys
from pathlib import Path
from math import atan, cos, pi, sin, sqrt
from random import choice, seed, uniform

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from citadel import (battlements, build_crown, crown, edge, export_keep,
                     facing, gold, hip_roof, lancet, painted_material,
                     pennant, pier, plinth, portal, red, root, slate, standard,
                     steel, stone, stone_block)
from model import aim, box, camera, finish, floor, iron, material, scene

oak = [
    painted_material("Heart of oak","412921","77452b","b98154",(1.1,1.1,4)),
    painted_material("Split pine","55372b","885537","bd885b",(1.1,1.1,4)),
    painted_material("Grey oak","402f27","755038","bb8959",(1.1,1.1,4)),
]
beam = painted_material("Tarred timbers","281e1a","4d3025","88583e",(3,3,.53))
end = painted_material("Hewn posts","472f23","915f37","c79559",(3,3,.55))
shakes = [painted_material("Split shakes","35271e",c,"977351",(2,2,1))
          for c in ("694732","815e43","654e3a")]
clay = [painted_material("Kiln tiles","57251c",c,"db8851",(2,2,.8))
        for c in ("9b4428","af502d","7e3528")]
lime = painted_material("Rough lime","73604b","b19b77","dac8a3",(1,1,1))
earth = painted_material("Rammed earth","483a28","785a39","a38a59",(.51,.51,1))


def roof(x,y,z,w,d,rise,stage):
    palette = [shakes,clay,slate,slate][stage-1]
    trim = [end,beam,steel,steel][stage-1]
    hip_roof(x,y,z,max(w,d),min(w,d),rise,d>w,palette,trim)


def shutter(z,w=.29,h=.55):
    box(iron,0,-.045,z,w,.135,h)
    for sign in (-1,1):
        box(beam,sign*(w/2+.033),-.088,z,.075,.106,h+.094)
        box(end,0,-.111,z+sign*h/2,w+.21,.13,.064)


def frame(span,bottom,h,bays,braced):
    pitch = (span-.14)/bays
    for i in range(bays+1):
        x = (i-bays/2)*pitch
        box(beam,x,-.044,bottom+h/2,.154,.167,h+.04)
        for z in [bottom+.16,bottom+h-.16]:
            box(iron,x,-.135,z,.174,.046,.069)
    for z in [bottom+.069,bottom+h-.069]:
        box(beam,0,-.044,z,span+.115,.18,.153)
    for i in range(bays):
        x = (i+.5-bays/2)*pitch
        if braced and i in (0,bays-1):
            box(beam,x,-.058,bottom+h/2,.115,.098,
                sqrt((h-.14)**2+(pitch-.14)**2),(0,atan((pitch-.14)/(h-.14))*(1 if i else -1),0))
        else:
            facing(x,0,False,shutter,bottom+h*.56,min(.42,pitch*.45),min(h*.49,.68))


def timber(x,y,bottom,w,d,h,plaster=False):
    if plaster:
        box(lime,x,y,bottom+h/2,w,d,h)
    else:
        n = round(h/.212)
        for i in range(n):
            box(choice(oak),x,y,bottom+h*(i+.5)/n,w+.04*(i%2),d+.04*(1-i%2),h/n-.004)
    for side,span in ((True,d),(False,w)):
        bays = max(2,round(span/1.26))
        facing(x-w/2*side,y-d/2*(not side),side,frame,span,bottom,h,bays,bays>=3)
    for sign in (-1,1):
        box(beam,x+sign*(w/2-.055),y+d/2,bottom+h/2,.17,.18,h)
        box(beam,x+w/2,y+sign*(d/2-.055),bottom+h/2,.18,.17,h)


def masonry(x,y,w,d,bottom,top,rough=False):
    n = max(1,round((top-bottom)/(.304 if rough else .252)))
    stone_block(x,y,bottom,w,d,n,(top-bottom)/n,plinth if rough else stone)


def stockade(span,base,h):
    n = round(span/.216)
    for i in range(n):
        x = span*((i+.5)/n-.5)
        height = h+uniform(-.043,.044)
        box(choice([end,end,oak[0]]),x,0,base+height*.5,span/n-.008,.184,height)
        box(end,x,0,base+height,.144,.143,.144,(0,pi/4,0))
    for z in (.22,.77):
        box(beam,0,-.12,base+h*z,span+.038,.104,.113)
        for i in range(0,n,3):
            box(iron,span*((i+.5)/n-.5),-.18,base+h*z,.046,.027,.046)


def shield_rack():
    for sign in (-1,1):
        box(beam,sign*.77,0,.85,.132,.136,1.35)
        box(end,sign*.77,0,.292,.195,.64,.122)
    for z in (.61,1.37):
        box(end,0,0,z,1.89,.118,.139)
    for x in (-.446,.446):
        for i in range(12):
            angle = i*pi/6
            box(iron,x+.422*sin(angle),-.145,.99+.422*cos(angle),
                .244,.12,.064,(0,angle,0))
            box(red,x+.194*sin(angle),-.133,.99+.194*cos(angle),
                .218,.084,.414,(0,angle,0))
        box(end,x,-.186,.99,.126,.055,.802)
        box(steel,x,-.24,.99,.198,.095,.198,(0,pi/4,0))


def courtyard(level):
    paved = level >= 3
    if paved:
        masonry(0,0,11.51,11.45,0,.226,True)
    else:
        box(earth,0,0,.105,11.29,11.21,.2)
        for i in range(50):
            box(choice(plinth+[earth]),uniform(-5.43,5.43),uniform(-5.42,-1.7),.209,
                uniform(.068,.175),uniform(.067,.182),uniform(.023,.055),(0,0,uniform(-1,1)))
    for i in range(9):
        n = [4,6,12,12][level-1]
        for j in range(n):
            box(choice(stone if level==4 else plinth),-.68+(j+.5-n/2)*.53,
                -5.38+.456*i,.232,.514,.44,.063)
    if level <= 2:
        facing(-4.66,-5.30,False,stockade,1.81,.18,1.33)
        facing(3.92,-5.30,False,stockade,3.35,.18,1.33)
        facing(-5.45,-2.36,True,stockade,5.86,.18,1.38)
        facing(-3.85,-3.47,False,shield_rack)
        for x,y in [(1.48,-2.51),(1.43,-3.22),(1.49,-2.51),(-3.23,-4.65)]:
            z = .87 if x==1.49 else .31
            box(oak[1],x,y,z+.25,.58,.54,.51)
            for s in (-1,1):
                box(beam,x+s*.204,y,z+.25,.071,.58,.56)
                box(beam,x,y+s*.19,z+.25,.61,.062,.56)
    else:
        for i in range(3):
            box(edge,-.68,-5.87+i*.126,.044+i*.037,2.96,.14,.088+i*.074)
    return finish("Court, paving and foundations",0,0,.012)


def lookout(x,y,w,level,main):
    # The east tower is enlarged first. The watchtower follows one stage later.
    height = ([5.98,6.83,8.52,9.52] if main else [5.06,5.84,6.39,7.77])[level-1]
    full_stone = level==4 or (level==3 and main)
    base = .205
    masonry(x,y,w+.2,w+.2,base,.68,True)
    if level==1:
        timber(x,y,.68,w,w,(height-.68)/2)
        timber(x,y,(height+.68)/2,w,w,(height-.68)/2)
    else:
        shaft = height if full_stone else height-1.42
        masonry(x,y,w,w,.68,shaft,level==2)
        for side in (True,False):
            if side == main:
                continue  # The other tower face meets the hall roof.
            sx,sy = x-w*.5*side,y-w*.5*(not side)
            for sign in (-1,1):
                tx,ty = sx+sign*w*.23*(not side),sy+sign*w*.23*side
                for z in [2.16,4.41,6.06,7.66]:
                    if z<shaft-.7:
                        facing(tx,ty,side,lancet,z,.18,.56)
                if level==4:
                    facing(sx+sign*(w/2-.17)*(not side),sy+sign*(w/2-.17)*side,side,
                           pier,.34,height-1.02,.282)
        if not full_stone:
            timber(x,y,shaft,w+.16,w+.16,1.42,level==2)
    if full_stone:
        if main:
            for u in (-.26,0,.26):
                facing(x-w/2,y+u*w,True,lancet,height-1.29,.17,.55)
        if level==4:
            crown(x,y,height,w,w)
        else:
            box(edge,x,y,height-.088,w+.29,w+.29,.165)
            battlements(x,y,height,w+.28,w+.28)
        box(stone[2],x,y,height-2.49,w+.17,w+.17,.128)
        if main:
            facing(x,y-w/2,False,standard,height-.62,.646,1.66)
        else:
            facing(x-w/2,y,True,standard,height-.62,.58,1.44)
        pennant(x,y,height+.08)
    else:
        box(beam,x,y,height,w+.44,w+.44,.285)
        for sign in (-1,1):
            for i in range(5):
                u = (i-2)*w*.211
                box(end,x+u,y+sign*w/2,height-.16,.123,.36,.33,(-sign*.58,0,0))
                box(end,x+sign*w/2,y+u,height-.16,.36,.123,.33,(0,sign*.58,0))
        if level==1 and main:
            for i in range(14):
                box(choice(oak),x,y+(i-6.5)*(w+.34)/14,height+.154,w+.32,(w+.34)/14-.01,.095)
            for sign in (-1,1):
                for i in range(6):
                    u = (i-2.5)*(w+.27)/6
                    for a,b in [(u,sign*(w/2+.08)),(sign*(w/2+.08),u)]:
                        box(beam,x+a,y+b,height+.34,.49,.49,.35)
                        box(end,x+a,y+b,height+.64,.34,.34,.36)
            facing(x,y-w/2,False,standard,height-.28,.54,1.36)
            pennant(x,y,height+.17)
        else:
            rise = 1.44 if main else 1.03
            roof(x,y,height+.19,w+.65,w+.61,rise,level)
            if main:
                pennant(x,y,height+.19+rise)
    return finish("Donjon" if main else "Watchtower",0,0,.012)


def range_block(level,x,y,w,d,top,rise):
    masonry(x,y,w+.16,d+.16,.19,.56,True)
    if level==1:
        if top>3.1:
            timber(x,y,.56,w,d,1.56)
            timber(x,y,2.12,w,d,top-2.12)
        else:
            timber(x,y,.56,w,d,top-.56)
    else:
        shaft = top-1.42 if level==2 else top
        masonry(x,y,w,d,.56,shaft,level==2)
        for side,span in ((True,d),(False,w)):
            sx,sy = x-w*.5*side,y-d*.5*(not side)
            n = round(span/1.17)
            for i in range(n):
                u = span*((i+.5)/n-.5)
                for z in (1.51,3.01,4.67):
                    if z<shaft-.51:
                        facing(sx+u*(not side),sy+u*side,side,lancet,z,.21 if level<4 else .293,.653)
            if level==4:
                for i in range(n+1):
                    u = max(-span/2+.16,min(span/2-.16,span*(i/n-.5)))
                    facing(sx+u*(not side),sy+u*side,side,pier,.24,top-.46,.217)
        if level==2:
            timber(x,y,shaft,w+.11,d+.11,1.42,True)
        else:
            box(edge,x,y,top-.23,w+.14,d+.14,.119)
    roof(x,y,top+.085,w+.46,d+.46,rise,level)


def gate(level):
    x,y = -.68,-1.64
    top = [2.78,3.11,3.57,4.16][level-1]
    w = 3.78 if level<3 else 4.12
    if level==1:
        for i in range(12):
            box(choice(oak),x,y+1,.21+(i+.5)*(top-.21)/12,w,2,(top-.21)/12)
        for dx in [-1.76,-.85,.85,1.76]:
            box(beam,x+dx,y-.096,top/2+.11,.195,.227,top-.13)
        for i in range(10):
            box(beam,x+(i-4.5)*.148,y-.098,1.35,.143,.172,1.69)
        for z in (.84,1.78,2.19):
            box(iron,x,y-.208,z,1.51,.086,.093)
        box(end,x,y-.138,2.31,2.08,.283,.176)
    else:
        masonry(x,y+1,w,2,.19,top,level==2)
        facing(x,y,False,portal,.72,.99+.064*level,.26+.12*level,oak[0] if level<4 else steel)
        for sign in (-1,1):
            facing(x+sign*(w/2-.186),y,False,pier,.234,top-.385,.283)
            if level>=3:
                facing(x+sign*1.27,y,False,standard,top-.35,.4,1.03)
    if level==4:
        box(edge,x,y+1,top,w+.2,2.22,.136)
        battlements(x,y+1,top+.08,w+.24,2.25)
    else:
        roof(x,y+.98,top+.084,w+.49,2.55,1.07,level)
    for i in range(level+1):
        h = (i+1)*.117
        box(choice(stone) if level>1 else oak[1],x,y-.106-(level-i)*.212,.26+h/2,
            1.86+level*.144,.216,h)
    return finish("Gatehouse and stair",0,0,.013)


def build(level):
    seed(405)
    if level==5:
        return build_crown()
    parts = [courtyard(level)]
    range_block(level,1.22,2.26,6.12+.20*level,4.91+.14*level,
                [3.84,4.49,4.94,5.74][level-1],1.22+.16*level)
    parts.append(finish("Great hall",0,0,.012))
    parts.append(lookout(3.66,.08,[2.8,2.95,3.33,3.32][level-1],level,True))
    parts.append(lookout(-.94,4.02,[2.05,2.18,2.31,2.47][level-1],level,False))
    range_block(level,-3.61,2.33,3.49,5.52,2.11+.374*level,1.18)
    if level>=3:
        range_block(level,-4.41,-2.14,2.12,4.63,2.51+.18*(level-3),.87)
    if level>=2:
        range_block(level,3.72,-3.05,3.19,3.76,2.19+.23*level,.98)
    else:
        facing(3.95,-1.40,False,stockade,3.16,.19,1.63)
        facing(5.43,-3.37,True,stockade,3.97,.19,1.33)
        # A store of squared oak beams where the east armoury will stand.
        for row in range(3):
            for i in range(4-row):
                box(choice(oak),4.34+(i+row*.5)*.216,-3.23,.322+row*.219,
                    .211,uniform(2.35,2.56),.215)
        for y in (-4.06,-2.4):
            for x in (4.11,5.19):
                box(beam,x,y,.53,.127,.121,.68)
    parts.append(finish("Flanking guard chambers",0,0,.011))
    parts.append(gate(level))
    return parts


def comparison(draft):
    # Lay the plots out along the camera's horizontal and vertical axes.
    floor.scale *= 1.8
    floor.is_shadow_catcher = False
    floor.data.materials.append(material("Meadow","625d3d"))
    scene.render.film_transparent = False
    scene.cycles.samples = 3 if draft else 10
    scene.render.resolution_x = 1500 if draft else 2520
    scene.render.resolution_y = 1080 if draft else 1814
    aim(0,0,57)
    camera.location.z += .94
    camera.location += camera.rotation_euler.to_matrix() @ Vector((0,0,18))
    offsets = [(-18.5,9.3),(0,9.3),(18.5,9.3),(-9.25,-10.65),(9.25,-10.65)]
    ivory = material("Numerals","fff0c4")
    for level,(sx,sy) in enumerate(offsets,1):
        name = ["I","II","III","IV","V"][level-1]
        collection = bpy.data.collections.new("Citadel "+name)
        scene.collection.children.link(collection)
        pos = Vector(((sx-sy/.66)/sqrt(2),(sx+sy/.66)/sqrt(2),0))
        for obj in build(level):
            obj.rotation_euler.z = pi/2
            obj.location = pos
            scene.collection.objects.unlink(obj)
            collection.objects.link(obj)
        # Camera-facing numerals below the tip of each plot.
        label = bpy.data.curves.new(name,"FONT")
        label.body = name
        label.size = 1.43
        label.align_x = "CENTER"
        label.align_y = "CENTER"
        tag = bpy.data.objects.new("Level "+name,label)
        collection.objects.link(tag)
        tag.location = pos + Vector((7.06,-7.06,.08)) + camera.rotation_euler.to_matrix() @ Vector((0,0,2))
        tag.rotation_euler = camera.rotation_euler
        tag.visible_shadow = False
        label.materials.append(ivory)
    if not draft:
        bpy.context.preferences.filepaths.save_version = 0
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type == "VIEW_3D":
                    area.spaces.active.region_3d.view_perspective = "CAMERA"
        bpy.ops.wm.save_as_mainfile(filepath=str(root/"art"/"citadel-progression.blend"))
    scene.render.filepath = str(root/(".tools/citadel-draft.png" if draft else "art/citadel-progression.png"))
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    task = sys.argv[sys.argv.index("--")+1]
    if task in ("board","draft"):
        comparison(task=="draft")
    else:
        stage = int(task)
        assert 1 <= stage <= 4
        export_keep(build(stage), f"stage-{stage}", 12)
