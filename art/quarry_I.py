"""Stage-I quarry worker's dwelling. Build with Blender -b -P art/quarry_I.py."""
import sys
from pathlib import Path
from math import sin, cos, pi
from random import choice, seed, uniform

import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"art"))
from model import aim, box, camera, faces, finish, floor, material, scene, sun, surfaces, vertices
from citadel import painted_material as paint

seed(654)
rock=[paint("Fieldstone","413e3a",c,"aaa094",(1.4,1.4,1.8))
      for c in ("716b61","7f786b","777067","867e70","69655e","8a7f74")]
cut=[paint("Unfinished limestone","59524a",c,"c0b7a3",(1.5,1.5,2))
     for c in ("91897a","a19887","837c70")]
clay=paint("Clay in joints","302923","645950","7b6f61",(1,1,1))
oak=[paint("Split wood","413024",c,"af8759",(2,2,.22))
     for c in ("78583c","886645","6d513b","8a6c4a")]
thatched=[paint("Weathered straw","483520",c,"c39d64",(1.7,1.7,.58))
          for c in ("836139","987343","9d7a4e","7b5f3d","a17c49")]
bark=paint("Bark","382a22","6a513e","9d7958",(1.9,1.9,.26))
wood_end=paint("End grain","5e4130","a68256","d9bc85",(2,2,1))
rope=paint("Hemp rope","58432c","98805a","c5a475",(2,2,2))
iron=paint("Battered iron","25272b","5a5a60","989b98",(1.4,1.4,.7))
shadow=material("Dark joint","25201e")
parts=[]

def face(indices,mat):
    faces.append(tuple(indices))
    surfaces.append(mat)

def part(name,bevel=.004):
    parts.append(finish(name,0,0,bevel))

def beam(mat,a,b,w,d=None):
    a,b=Vector(a),Vector(b)
    v=b-a
    box(mat,*((a+b)*.5),w,d or w,v.length,v.to_track_quat("Z","Y").to_euler())

def rod(a,b,r,mat,end=None,r2=None,sides=7):
    a,b=Vector(a),Vector(b)
    q=(b-a).to_track_quat("Z","Y")
    start=len(vertices)
    for p,radius in ((a,r),(b,r if r2 is None else r2)):
        for i in range(sides):
            u=i*2*pi/sides
            vertices.append(p+q@Vector((radius*cos(u),radius*sin(u),0)))
    face(range(start+sides-1,start-1,-1),end or mat)
    face(range(start+sides,start+2*sides),end or mat)
    for i in range(sides):
        j=(i+1)%sides
        face((start+i,start+j,start+j+sides,start+i+sides),mat)

def block(mat,x,y,z,w,d,h):
    """Four courses of vertices form chipped edges around a roughly split block."""
    cut_w=uniform(.11,.23)
    cut_d=uniform(.10,.24)
    outline=[(-.5+cut_w,-.5),(.5-cut_w,-.5),(.5,-.5+cut_d),(.5,.5-cut_d),
             (.5-cut_w,.5),(-.5+cut_w,.5),(-.5,.5-cut_d),(-.5,-.5+cut_d)]
    start=len(vertices)
    for q,scale in ((0,.84),(.19,.984),(.77,1),(1,.81)):
        for a,b in outline:
            jitter=uniform(-.043,.043)
            dz=uniform(-.054,.054)
            vertices.append((x+(a*scale+jitter)*w,y+(b*scale+jitter)*d,z+(q+.45*dz)*h))
    face(range(start+7,start-1,-1),mat)
    face(range(start+24,start+32),mat)
    for row in range(3):
        a=start+row*8
        for i in range(8):
            j=(i+1)%8
            face((a+i,a+j,a+8+j,a+8+i),mat)

def course(a,b,z,h,cross,along_x,depth,stagger):
    span=b-a
    if span<=0:
        return
    n=max(1,round(span/.35))
    joints=[a]+[a+(i+stagger+uniform(-.112,.112))*span/n for i in range(1,n)]+[b]
    for l,r in zip(joints,joints[1:]):
        if along_x:
            block(choice(rock),(l+r)/2,cross+uniform(-.022,.025),z,r-l-.006,depth,h)
        else:
            block(choice(rock),cross+uniform(-.022,.025),(l+r)/2,z,depth,r-l-.006,h)

house_x,house_y=.22,.59
left,right=-.77,1.21
front,back=-.328,1.509
door_x=.195
door_l,door_r=door_x-.296,door_x+.296
wall_height=1.19
window_a,window_b=.464,.713
# Mortar cores stop at the two real openings.
for a,b in ((left,door_l),(door_r,right)):
    box(clay,(a+b)/2,front+.041,.593,b-a,.16,1.15)
box(clay,house_x,back-.073,.593,right-left-.24,.16,1.15)
box(clay,left+.066,house_y,.593,.163,back-front-.22,1.15)
for a,b in ((front+.14,window_a),(window_b,back-.14)):
    box(clay,right-.068,(a+b)/2,.59,.16,b-a,1.15)
box(clay,right-.069,(window_a+window_b)/2,.405,.16,window_b-window_a,.80)
for row in range(5):
    z=.016+row*.232
    amount=.041 if row==0 else .002
    off=-.21 if row%2 else .16
    for side in (-1,1):
        across=front if side<0 else back
        spans=[(left-amount-.026,door_l),(door_r,right+amount+.026)] if side<0 else [(left-amount-.026,right+amount+.026)]
        for a,b in spans:
            course(a,b,z,.224,across,True,.265+amount,off)
    for side in (-1,1):
        across=left if side<0 else right
        limit_a,limit_b=front+.121,back-.121
        spans=[(limit_a,window_a),(window_b,limit_b)] if side>0 and row==3 else [(limit_a,limit_b)]
        for a,b in spans:
            course(a,b,z,.224,across,False,.256+amount,-off)
beam(oak[0],(door_l-.058,front-.079,.058),(door_l-.038,front-.078,1.112),.116)
beam(oak[2],(door_r+.037,front-.076,.050),(door_r+.032,front-.084,1.123),.115)
beam(oak[1],(door_l-.125,front-.09,1.151),(door_r+.137,front-.092,1.168),.177,.16)
box(shadow,door_x,front+.023,.546,.595,.071,1.033)
for i in range(6):
    x=door_l+(i+.5)*(door_r-door_l)/6
    beam(choice(oak),(x,front-.04,.035+uniform(-.008,.026)),
         (x+uniform(-.022,.022),front-.043,1.105),.101,.086)
for z in (.275,.843):
    box(iron,door_l+.125,front-.102,z,.231,.044,.058)
    for j in range(2):
        box(cut[2],door_l+.069+j*.119,front-.128,z,.026,.016,.026)
rod((door_r-.174,front-.13,.569),(door_r-.174,front-.13,.663),.019,iron)
block(rock[2],door_x,front-.157,.005,.582,.31,.069)
part("01 | Masonry walls and plank door")

# A compact gable roof, with the straw laid down the two planes.
def roof(side,t,y,h=0):
    return (house_x+side*1.178*t,y,2.035-.855*t-.043*t*t+h)

for side in (-1,1):
    for y in (front,back):
        for i in range(7):
            a,b=i/7,(i+1)/7
            p,q=roof(side,a,y,-.04),roof(side,b,y,-.04)
            start=len(vertices)
            vertices.extend([(p[0],y,1.161),(q[0],y,1.161),q,p])
            face(range(start,start+4),oak[i%len(oak)])
        rod((house_x-.98,y,1.167),(house_x+.998,y,1.178),.048,bark,wood_end,sides=8)
    for row in range(6):
        a,b=row/6,(row+1)/6
        for col in range(14):
            y0=-.49+col*2.169/14
            y1=y0+2.169/14
            start=len(vertices)
            vertices.extend((roof(side,a,y0,-.015),roof(side,b,y0,-.015),
                             roof(side,b,y1,-.015),roof(side,a,y1,-.015)))
            ix=range(start,start+4)
            face(ix if side>0 else reversed(ix),thatched[0])
        for i in range(35):
            y=-.486+2.162*(i+.5)/35+uniform(-.018,.017)
            mat=choice(thatched)
            for k in (-1,0,1):
                u=y+.017*k
                rod(roof(side,a,u,.031),
                    roof(side,min(1.075,b+uniform(.028,.127)),u+uniform(-.018,.018),.048),
                    uniform(.008,.015),mat,r2=.0018,sides=4)
rod((house_x,-.545,2.083),(house_x-.035,1.75,2.091),.066,bark,wood_end,sides=9)
for y in (-.44,1.64):
    for band in (-.028,0,.026):
        pts=[(house_x-.01+.075*cos(i*pi/9),y+band,2.078+.074*sin(i*pi/9))
             for i in range(19)]
        for a,b in zip(pts,pts[1:]):
            rod(a,b,.011,rope,sides=5)
part("02 | Thatched roof and bound ridge",0)

# Stand for rough dressing of stone, with an unobstructed path to the door.
bench_x,bench_y=.67,-1.183
for sx in (-1,1):
    for sy in (-1,1):
        a=(bench_x+sx*.477,bench_y+sy*.252,.028)
        b=(bench_x+sx*.381,bench_y+sy*.167,.454)
        beam(oak[(sx+sy)%4],a,b,.102,.127)
    beam(oak[0],(bench_x+sx*.424,bench_y-.225,.242),
         (bench_x+sx*.421,bench_y+.223,.25),.077,.093)
for y in (-.137,0,.138):
    beam(choice(oak),(bench_x-.523,bench_y+y,.457),
         (bench_x+.517,bench_y+y+.012,.468),.143,.082)
beam(oak[2],(bench_x-.477,bench_y-.192,.271),
     (bench_x+.464,bench_y-.188,.281),.069)
block(cut[1],bench_x-.047,bench_y+.006,.501,.564,.341,.216)
block(cut[0],-.388,-1.378,.011,.381,.36,.378)
block(cut[2],-.637,-1.086,.008,.386,.333,.303)
for i in range(13):
    x,y=uniform(-.88,-.25),uniform(-1.755,-1.423)
    block(choice(rock),x,y,.003,uniform(.047,.113),uniform(.04,.083),uniform(.029,.069))
# A heavy pick leans against the right edge, with the head on the ground.
pick_start=len(vertices)
rod((1.023,-1.511,.086),(.870,-1.347,.497),.031,oak[1],r2=.027,sides=7)
outline=[(.741,.031),(.893,.075),(1.003,.136),(1.086,.135),(1.173,.095),(1.279,.043),
         (1.161,.047),(1.034,.073),(.927,.039)]
for y in (-1.542,-1.469):
    p=len(vertices)
    vertices.extend([(x,y,z) for x,z in outline])
    face(range(p,p+len(outline)),iron)
for i in range(len(outline)):
    j=(i+1)%len(outline)
    face((p-len(outline)+i,p-len(outline)+j,p+j,p+i),iron)
for i in range(pick_start,len(vertices)):
    x,y,z=vertices[i]
    vertices[i]=(x+.298,y-.103,z)
for x,y,k in [(-.85,-.37,.11),(1.31,-.34,.116),(-.21,-.57,.087),(.58,-.638,.072),(1.263,.72,.126)]:
    block(choice(rock),x,y,.003,k,k*.8,k*.43)
part("03 | Stone-dressing trestle, pick and rubble")

bpy.context.view_layer.update()
depsgraph=bpy.context.evaluated_depsgraph_get()
extent=max(abs((obj.matrix_world@v.co)[axis]) for obj in parts
           for v in obj.evaluated_get(depsgraph).data.vertices for axis in (0,1))
assert extent<=2,extent
print(f"Maximum extent from plot center: {extent:.3f} cells (limit 2)")

# Match the woodcutter's camera, illumination and sprite export scale.
sun.rotation_euler=Vector((-.20,.84,-1.28)).to_track_quat("-Z","Y").to_euler()
sun.data.energy=4
scene.world.color=(.64,.69,.8)
floor.is_shadow_catcher=False
floor.data.materials.append(material("Preview meadow","77734f"))
grid=material("Guide lines","99936b")
border=material("Plot boundary","c0b182")
for i in range(-4,5):
    m=border if abs(i)==2 else grid
    run=4 if abs(i)==2 else 8
    box(m,i,0,.003,.012,run,.004)
    box(m,0,i,.006,run,.012,.003)
guide=finish("4 x 4 plot guide",0,0,0)
aim(0,0,6.85)
camera.location.z+=.384
scene.render.film_transparent=False
scene.render.resolution_x=scene.render.resolution_y=1080
scene.cycles.samples=12
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            area.spaces.active.region_3d.view_perspective="CAMERA"
bpy.context.preferences.filepaths.save_version=0
scene.render.filepath=str(root/"art/quarry-I-4x4-grid.png")
bpy.ops.wm.save_as_mainfile(filepath=str(root/"art/quarry-I-4x4.blend"))
bpy.ops.render.render(write_still=True)

guide.hide_render=True
floor.is_shadow_catcher=True
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=512
aim(0,0,9)
camera.location.z+=.7
scene.render.filepath=str(root/"assets/castle/quarry-I-4x4.png")
bpy.ops.render.render(write_still=True)
