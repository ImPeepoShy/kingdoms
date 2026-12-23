"""Architectural studies, independent of in-game stage exports."""
import sys
from pathlib import Path
from math import pi, sqrt
from random import choice, seed, uniform
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from citadel_stages import (oak, end, beam, shakes, earth, stockade, shield_rack,
                            facing, masonry, hip_roof, pennant, standard, stone, plinth)
from model import (box, finish, camera, scene, floor, sun, iron, material, aim)

# Restrained ink edges and warm highlights on the broad timber surfaces.
for mat in oak+[end,beam]+shakes:
    tree=mat.node_tree
    ramp=tree.nodes.get('Color Ramp').color_ramp
    for i,stop in enumerate(ramp.elements):
        rgb=Vector(stop.color[:3])
        grey=Vector((.32,.32,.32))*sum(rgb)
        rgb=rgb.lerp(grey,.29 if mat not in shakes else .7)
        stop.color=(*(rgb*(.9 if mat in shakes else 1.33)),1)
    tree.nodes.get("Bump").inputs["Strength"].default_value=.035
    tree.nodes.get("Noise Texture").inputs["Scale"].default_value=2.8
paper=material("Buff paper","deccab")
paper.node_tree.nodes.get('Bump').inputs["Strength"].default_value=0
for s,k in zip(paper.node_tree.nodes.get("Color Ramp").color_ramp.elements,[.95,1.05]):
    s.color=(.73*k,.60*k,.43*k,1)
floor.data.materials.append(paper)
floor.is_shadow_catcher=False
floor.scale*=2
sun.rotation_euler=Vector((-.12,.87,-1.45)).to_track_quat("-Z","Y").to_euler()
sun.data.angle=.22
scene.world.color=(.58,.65,.78)
scene.render.film_transparent=False

def hut(x,y,z,w,d,h):
    hip_roof(x,y,z,max(w,d)+.38,min(w,d)+.38,h,d>w,shakes,beam)

def rail(span,z,crenel):
    n=round(span/.6)
    box(beam,0,0,z+.135,span,.17,.27)
    for i in range(n):
        u=span*((i+.5)/n-.5)
        for j in [-1,0,1]:
            box(end,u+j*.127,0,z+.337,.119,.17,.6 if crenel else .35)
        box(beam,u,0,z+.638 if crenel else z+.5,.43,.21,.068)
    if not crenel:
        box(end,0,0,z+.535,span,.22,.07)

def deck(x,y,z,w,d,crenel=True,opening=0):
    box(beam,x,y,z-.11,w,d,.19)
    for i in range(14):
        box(choice(oak),x,y+(i-6.5)*d/14,z,w,d/14-.012,.07)
    for sign in (-1,1):
        cut=opening if sign<0 else 0
        facing(x-cut/2,y+sign*(d/2-.09),False,rail,w-cut,z,crenel)
        facing(x+sign*(w/2-.09),y,True,rail,d-.35,z,crenel)

def wall(span,low,h,bays,brace,castle):
    p=(span-.18)/bays
    for j in range(bays+1):
        x=(j-bays/2)*p
        box(beam,x,-.036,low+h/2,.166,.169,h)
        for s in [.15,h-.15]:
            box(iron,x,-.12,low+s,.175,.057,.085)
        if j==bays: continue
        x+=p/2
        if brace and j in [0,bays-1]:
            from math import atan
            box(end,x,-.056,low+h/2,.122,.11,sqrt((p-.14)**2+(h-.14)**2),
                (0,atan((p-.14)/(h-.14))*(1 if j else -1),0))
        else:
            width=.15 if castle else .36
            box(iron,x,-.044,low+h*.56,width,.068,.51 if castle else .33)
            box(end,x,-.077,low+h*.56-.26 if castle else low+h*.56-.17,width+.122,.137,.064)
    for z in [low+.055,low+h-.055]:
        box(beam,0,-.062,z,span+.16,.174,.14)

def block(x,y,z,w,d,h,floors,brace=False,castle=True):
    n=round(h/.19)
    for i in range(n):
        a=.088*(i%2)
        box(choice(oak),x,y,z+(i+.5)*h/n,w+a,d+.088-a,h/n-.006)
    for i in range(floors):
        for side,span in ((True,d),(False,w)):
            facing(x-w/2*side,y-d/2*(not side),side,wall,span,z+i*h/floors,h/floors,
                   max(3,round(span/1.05)),brace and i==0,castle)

def braces(x,y,z,w,d):
    for sign in (-1,1):
        for i in range(6):
            u=(i-2.5)/6
            box(end,x+u*w,y+sign*(d/2+.11),z-.36,.133,.15,.86,(-sign*.64,0,0))
            box(end,x+sign*(w/2+.11),y+u*d,z-.36,.15,.133,.86,(0,sign*.64,0))
    box(beam,x,y,z-.083,w+.794,d+.794,.208)

def tower(v,main):
    x,y,w=(3.47,.05,3.21) if main else (-1.24,3.85,2.38)
    top=(8.52 if main else 6.46)
    masonry(x,y,w+.22,w+.22,.15,.63,True)
    if v==1 or (v==3 and not main):
        t=top-.38
        block(x,y,.63,w,w,t-.63,4 if main else 3)
        braces(x,y,t,w,w)
        deck(x,y,t+.04,w+.77,w+.77)
        if not main and v==1:
            for a in [-1,1]:
                for b in [-1,1]:
                    box(beam,x+a*w*.43,y+b*w*.43,t+.49,.18,.18,1.06)
            hut(x,y,t+1.02,w+.64,w+.64,.85)
        if main: pennant(x,y,t+.06)
    elif v==2:
        t=top-1.6
        block(x,y,.63,w,w,t-.63,3 if main else 2,True)
        braces(x,y,t,w,w)
        block(x,y,t,w+.7,w+.7,1.21,1,False,False)
        hut(x,y,t+1.26,w+.82,w+.82,1.23 if main else .92)
        if main: pennant(x,y,t+2.49)
    else:
        t=6.21
        block(x,y,.63,w+.58,w+.58,t-.63,3,True)
        deck(x,y,t,w+1.06,w+1.06,True)
        block(x+.15,y+.15,t,2.42,2.45,2.29,1)
        hut(x+.15,y+.15,t+2.34,2.52,2.54,.8)
        pennant(x+.15,y+.15,t+3.14)
    if main:
        facing(x,y-w/2-(.29 if v==3 else 0)-.034,False,standard,t-.41,.62,1.87)

def garrison():
    # Open-sided lean-to against the foot of the keep.
    for x in (2.65,5.04):
        for y,h in ((-1.82,2.77),(-4.22,2.09)):
            box(plinth[0],x,y,.32,.35,.35,.32)
            box(end,x,y,(h+.42)/2,.172,.177,h-.42)
            box(iron,x,y,.57,.204,.211,.119)
        box(beam,x,-3.02,2.43,.17,2.98,.18,(.276,0,0))
        box(end,x+(.25 if x<4 else -.25),-4.22,1.821,.125,.141,.794,
            (0,.81 if x<4 else -.81,0))
    for y,h in ((-1.82,2.77),(-4.22,2.09)):
        box(beam,3.845,y,h,2.98,.18,.16)
    for row in range(10):
        for col in range(10):
            box(choice(shakes),2.459+col*.308,-4.40+row*.286,2.19+row*.081,
                .306,.338,.084,(.218,0,0))
    for x in (2.29,5.397):
        box(beam,x,-3.10,2.57,.097,3.05,.14,(.276,0,0))
    for x in (3.10,4.59):
        box(beam,x,-3.18,.41,.162,.52,.46)
    for y in (-3.05,-3.31):
        box(oak[1],3.845,y,.658,2.12,.245,.097)


def fortified_gate(x):
    box(iron,x,-2.083,1.51,2.12,.112,2.27)
    for sign in (-1,1):
        for j in range(6):
            box(oak[j%3],x+sign*(.095+j*.157),-2.153,1.49,.149,.124,2.01)
        for h in (.71,1.57,2.3):
            box(iron,x+sign*.515,-2.241,h,.96,.073,.118)
            for dx in (.15,.54,.88):
                box(plinth[1],x+sign*dx,-2.289,h,.051,.041,.051)
        box(beam,x+sign*1.126,-2.145,1.49,.306,.475,2.56)
        for h in (.42,2.47):
            box(iron,x+sign*1.126,-2.15,h,.329,.494,.141)
        box(iron,x+sign*.168,-2.258,1.33,.095,.113,.19)
    box(end,x,-2.146,2.688,2.96,.499,.243)
    for i in range(3):
        box(stone[2],x,-2.874+i*.235,.242+.054*i,2.32,.245,.124+.108*i)


def keep(v,opened=False):
    seed(742)
    box(earth,0,0,.086,11.38,11.3,.169)
    for i in range(10):
        for j in range(5):
            box(choice(plinth),-.59+(j-2)*.443,-5.43+i*.411,.174,.431,.394,.071)
    for i in range(54):
        box(choice(plinth),uniform(-5.4,5.4),uniform(-5.4,-2.14),.168,
            uniform(.05,.189),uniform(.054,.15),.066,(0,0,uniform(-1,1)))
    if not opened:
        for x,w in [(-3.85,3.21),(3.43,4.0)]:
            facing(x,-5.41,False,stockade,w,.155,1.05)
        facing(-5.41,-4.27,True,stockade,2.4,.155,1.05)
        facing(5.41,-3.39,True,stockade,4,.155,1.05)
    else:
        garrison()
        for x in (1.865,5.075):
            for y in (-1.555,1.655):
                box(beam,x,y,4.251,.319,.319,7.53)
                for z in (.8,2.51,4.38,6.26,7.61):
                    box(iron,x,y,z,.358,.358,.139)
        for i in range(4):
            x=-4.85+.261*i
            box(end,x,-3.555,1.17,.048,.048,1.951+.12*(i%2))
            box(iron,x,-3.555,2.183+.06*(i%2),.107,.11,.235,(0,0,pi/4))
        box(beam,-4.46,-3.56,.91,1.21,.154,.123)
        for x in (-5.01,-3.93):
            box(beam,x,-3.56,.58,.103,.15,.827)
    facing(-3.42,-3.74,False,shield_rack)
    block(1.02,2.29,.18,6.42,5.36,4.49,3,True)
    if v==3:
        deck(1.02,2.29,4.7,6.68,5.61)
        block(.57,1.65,4.7,2.16,2.74,1.04,1,False,False)
        hut(.57,1.65,5.77,2.16,2.74,.78)
    else:
        hut(1.02,2.29,4.74,6.52,5.46,1.22 if v==1 else 1.59)
    block(-3.71,1,.18,3.02,8.35,2.71,2,True,False)
    if v==1:
        deck(-3.71,1,2.97,3.25,8.59)
    else:
        hut(-3.71,1,2.97,3.02,8.35,.67)
    tower(v,False)
    tower(v,True)
    x=-.55
    block(x,-.64,.18,3.75,2.54,2.91,2,False)
    if v==2:
        braces(x,-.64,3.08,3.75,2.54)
        block(x,-.64,3.08,4.39,3.18,1,1,False,False)
        hut(x,-.64,4.11,4.39,3.18,.71)
    elif v==3:
        deck(x,-.64,3.12,3.94,2.8)
    else:
        hut(-.11,-.64,3.08,3.19,2.58,.78)
    if opened:
        fortified_gate(x)
        return finish("Open courtyard study",0,0,.014)
    for j in range(10):
        box(beam,x+(j-4.5)*.135,-2.109,1.378,.131,.148,1.698)
    for sign in (-1,1):
        box(end,x+sign*.787,-2.11,1.38,.185,.328,1.985)
        for z in [.81,1.78]:
            box(iron,x+sign*.37,-2.207,z,.614,.046,.09)
    box(end,x,-2.16,2.31,1.99,.38,.21)
    for i in range(3):
        box(choice(oak),x,-2.68+i*.22,.226+.06*i,2,.223,.118*(i+1))
    return finish("Study "+str(v),0,0,.014)

def log_base(x,y,w,d,h):
    masonry(x,y,w+.24,d+.24,.14,.68,True)
    count=round((h-.68)/.215)
    step=(h-.68)/count
    for i in range(count):
        extra=.18 if i%2 else -.05
        mat=choice(oak)
        box(mat,x,y,.68+(i+.5)*step,w+extra,d+.13-extra,step-.005)
    for a in (-1,1):
        for b in (-1,1):
            u,v=x+a*(w/2-.078),y+b*(d/2-.078)
            box(beam,u,v,(h+.65)/2,.29,.29,h-.65)
            for z in (.85,h-.24):
                box(iron,u,v,z,.324,.324,.14)
    box(beam,x,y,h-.074,w+.21,d+.21,.16)

def spur(h):
    box(plinth[0],0,-.27,.52,.52,.81,.65)
    box(end,0,-.34,.62+h/2,.27,.306,h+.06,(-.52/h,0,0))
    for t in (.15,.79):
        box(iron,0,-.34+.52*(t-.5),.62+h*t,.3,.34,.14,(-.52/h,0,0))

def loft(x,y,w,z,roofed):
    # The wall walk is carried by pairs of long diagonal corbels.
    for sign in (-1,1):
        for i in range(5):
            u=w*(i-2)/4.3
            box(end,x+u,y+sign*(w/2+.24),z-.54,.17,.19,1.14,(-sign*.61,0,0))
            box(end,x+sign*(w/2+.24),y+u,z-.54,.19,.17,1.14,(0,sign*.61,0))
    box(beam,x,y,z-.115,w+1.12,w+1.12,.24)
    for i in range(19):
        box(choice(oak),x,y+(i-9)*(w+1)/19,z,w+1,(w+1)/19-.009,.078)
    for sign in (-1,1):
        for side in (False,True):
            for j in range(25):
                u=(w+.87)*(j-12)/24
                v=sign*(w+.87)/2
                a,b=(v,u) if side else (u,v)
                h=.68 if roofed else (.52 if j%5 in (2,3) else 1.04)
                box(choice([oak[0],oak[2],end]),x+a,y+b,z+h/2,.171 if side else (w+.87)/24-.006,
                    (w+.87)/24-.006 if side else .171,h)
            for h in (.145,.47):
                v=sign*(w+1.064)/2
                box(beam,x+(v if side else 0),y+(0 if side else v),z+h,
                    .107 if side else w+1.16,w+1.16 if side else .107,.108)
        for a in (-1,1):
            box(beam,x+a*(w+.84)/2,y+sign*(w+.84)/2,z+.62,.225,.225,1.5 if roofed else 1.13)
    if roofed:
        hut(x,y,z+1.39,w+1.23,w+1.23,1.24)
    else:
        pennant(x,y,z+.04)
        pennant_base=.66
        box(beam,x,y,z+pennant_base/2,.125,.125,pennant_base)

def redoubt():
    seed(742)
    box(earth,0,0,.086,11.38,11.3,.169)
    for i in range(8):
        for j in range(5):
            box(choice(plinth),-.55+(j-2)*.468,-5.43+i*.413,.176,.455,.398,.074)
    for i in range(70):
        box(choice(plinth),uniform(-5.4,5.4),uniform(-5.4,-2.14),.164,
            uniform(.05,.17),uniform(.054,.15),.066,(0,0,uniform(-1,1)))
    garrison()
    log_base(1.02,2.29,6.42,5.36,4.36)
    hut(1.02,2.29,4.42,6.55,5.48,1.19)
    log_base(3.47,.05,3.37,3.37,7.61)
    loft(3.47,.05,3.37,7.68,False)
    facing(2.03,-1.64,False,spur,3.47)
    facing(4.93,-1.64,False,spur,1.65)
    for dx in (-.87,.87):
        box(iron,3.47+dx,-1.75,5.6,.126,.069,.69)
    for dy in (-.78,.78):
        box(iron,1.69,.05+dy,5.95,.064,.133,.62)
    facing(3.47,-1.66,False,standard,7.22,.85,3.07)
    log_base(-1.24,3.85,2.29,2.29,5.78)
    loft(-1.24,3.85,2.29,5.85,True)
    log_base(-3.52,2.89,3.15,4.64,3.18)
    hut(-3.52,2.89,3.22,3.32,4.74,.94)
    for y in (1.19,3.04,4.67):
        facing(-5.095,y,True,spur,2.38)
    for y in (2.12,3.89):
        box(iron,-5.19,y,2.21,.06,.142,.57)
    log_base(-3.72,-.63,2.51,2.75,1.98)
    deck(-3.72,-.63,2.07,2.84,3.01,opening=1.38)
    for i in range(11):
        z=.18+.173*(i+1)
        box(beam,-3.03,-4.59+.245*i,z/2,1.18,.255,z)
        box(end,-3.03,-4.59+.245*i,z,1.26,.261,.073)
    for x in (-3.68,-2.38):
        box(beam,x,-3.355,1.63,.105,3.26,.123,(.614,0,0))
        for i in (0,5,10):
            box(beam,x,-4.59+.245*i,.562+.173*i,.115,.118,.645)
    facing(-4.52,-2.47,False,shield_rack)
    log_base(-.55,-.64,3.75,2.54,3.04)
    hut(-.55,-.64,3.09,3.92,2.63,.79)
    fortified_gate(-.55)
    return finish("Timber redoubt",0,0,.018)

if "--redoubt" in sys.argv:
    obj=redoubt()
    obj.rotation_euler.z=pi/2
    assert all(max(abs(v.co.x),abs(v.co.y)) <= 6 for v in obj.data.vertices)
    aim(0,0,18.75)
    camera.location.z+=1.91
    scene.cycles.samples=10
    scene.render.resolution_x=scene.render.resolution_y=1280
    scene.render.filepath=str(Path(__file__).parent/"timber-redoubt.png")
elif "--courtyard" in sys.argv:
    obj=keep(1,True)
    obj.rotation_euler.z=pi/2
    assert all(max(abs(v.co.x),abs(v.co.y)) <= 6 for v in obj.data.vertices)
    aim(0,0,18.75)
    camera.location.z+=1.91
    scene.cycles.samples=12
    scene.render.resolution_x=scene.render.resolution_y=1280
    scene.render.filepath=str(Path(__file__).parent/"timber-courtyard.png")
else:
    for v in [1,2,3]:
        obj=keep(v)
        obj.rotation_euler.z=pi/2
        obj.location=Vector((1,1,0))*((v-2)*19/sqrt(2))
    aim(0,0,57)
    camera.location.z+=1.38
    scene.cycles.samples=6
    scene.render.resolution_x=2400
    scene.render.resolution_y=876
    scene.render.filepath=str(Path(__file__).parent/"timber-studies.png")
bpy.ops.render.render(write_still=True)
