"""Build the wattle-and-straw farm dwelling and its 4 x 4 sprite."""
import sys
from pathlib import Path
from math import cos, sin, pi
from random import choice, seed, uniform

import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"art"))
from model import aim, box, camera, faces, finish, floor, material, scene, sun, surfaces, vertices
from citadel import painted_material as paint

seed(903)
oak=[paint("Rough beam","3c2b21",m,"b18a5e",(2,2,.22))
     for m in ("795a3d","6b4c36","876344")]
willow=[paint("Wattle willow","36291e",m,"9c7951",(2,2,.28))
        for m in ("644b33","75583b","795d41")]
daub=[paint("Clay daub","5b4b3b",m,"bbab8c",(1.6,1.6,2))
      for m in ("95826b","a49072","8e795f")]
straw=[paint("Old rye straw","493622",m,"c5a36d",(1.8,1.8,.65))
       for m in ("8b6a3b","a18048","947143","a48752","775b35")]
grain=[paint("Golden straw","76532b",m,"e4bf79",(1.8,1.8,.25))
       for m in ("b28a47","c6a262","b99756")]
rope=paint("Hemp rope","58432c","98805a","c5a475",(2,2,2))
ground=material("Earthen floor","68563f")
inside=material("Dim interior","302820")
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

def weave(a,b,bottom,top,face_at,turn=False):
    """Horizontal withies follow alternating sides of the uprights."""
    def p(u,v,z):
        return (face_at-v,u,z) if turn else (u,face_at+v,z)
    pitch=.129
    count=max(2,round((b-a)/pitch))
    for k in range(count+1):
        u=a+(b-a)*k/count
        rod(p(u,0,bottom),p(u+.012,0,top),.026,willow[k%3],sides=6)
    for row in range(round((top-bottom)/.083)):
        z=bottom+.041+row*.083
        mat=choice(willow)
        points=[p(a+(b-a)*i/(count*3),.025*cos(i*pi/3+row*pi),
                  z+.011*sin(i*.56+row)) for i in range(count*3+1)]
        for p0,p1 in zip(points,points[1:]):
            rod(p0,p1,.026,mat,sides=6)

x,y=.16,.69
left,right=x-.895,x+.895
front,back=y-.785,y+.785
floor_height,wall_top=.072,1.172
box(ground,x,y,.033,1.78,1.56,.066)
# Small room with a real open doorway and deep shadow behind it.
box(ground,x,back-.045,.612,1.694,.105,1.087)
for side in (-1,1):
    sx=left if side<0 else right
    box(inside,sx-.057*side,y,.61,.144,1.477,1.083)
    for dy in (front,back):
        beam(oak[(side+1)//2],(sx,dy,.056),(sx-.022*side,dy,1.309),.133,.128)
    beam(oak[0],(sx,front,.101),(sx,back,.097),.138,.118)
    weave(front+.058,back-.062,.116,wall_top,sx,turn=True)
weave(left+.059,right-.055,.116,wall_top,back)
for fy in (front,back):
    beam(oak[1],(left,fy,1.175),(right,fy,1.179),.127,.11)
door_l,door_r=-.437,.16
for a,b in ((left+.048,door_l),(door_r,right-.055)):
    box(inside,(a+b)/2,front+.066,.584,b-a,.084,1.063)
    weave(a,b,.12,wall_top,front)
for sx in (door_l,door_r):
    beam(oak[1],(sx,front-.039,.041),(sx+.016,front-.041,1.166),.104,.112)
beam(oak[2],(door_l-.11,front-.063,1.157),(door_r+.124,front-.06,1.158),.125,.149)
box(oak[0],(door_l+door_r)/2,front-.031,.055,.70,.216,.087)
# Clay fragments over the exposed wicker. Shape follows the wall instead of floating above it.
for py,pz,wy,h in ((.42,.66,.43,.478),(1.04,.46,.39,.33),(.67,.393,.47,.29)):
    start=len(vertices)
    for i in range(12):
        a=i*pi/6
        f=uniform(.84,1.13)
        vertices.append((right+.069+.009*cos(2*a),py+wy*f*cos(a),pz+h*f*sin(a)))
    face(range(start,start+12),daub[0])
    offset=len(vertices)
    for i in range(12):
        u,v,w=vertices[start+i]
        vertices.append((u-.093,v,w))
    for i in range(12):
        j=(i+1)%12
        face((start+i,offset+i,offset+j,start+j),daub[2])
part("01 | Wattle wall, clay and open entrance")

def roof(side,t,ry,offset=0):
    return (x+side*1.126*t,ry,1.969-.825*t-.047*t*t+offset)

for side in (-1,1):
    for gable_y in (front,back):
        for i in range(8):
            a,b=i/8,(i+1)/8
            p,q=roof(side,a,gable_y,-.076),roof(side,b,gable_y,-.076)
            start=len(vertices)
            vertices.extend([(p[0],gable_y,1.128),(q[0],gable_y,1.128),q,p])
            face(range(start,start+4),willow[i%3])
        for i in range(8):
            z=1.19+i*.083
            span=max(.052,1.10*(1-(z-1.10)/.79))
            y_strip=gable_y+(-.026 if gable_y==front else .026)
            rod((x,y_strip,z),(x+side*span,y_strip,z+.009),.033,willow[i%3],sides=6)
    for row in range(5):
        a,b=row/5,(row+1)/5
        for col in range(12):
            u=-.27+col*1.946/12
            v=u+1.946/12
            start=len(vertices)
            vertices.extend([roof(side,a,u,-.027),roof(side,b,u,-.027),
                             roof(side,b,v,-.027),roof(side,a,v,-.027)])
            face(range(start,start+4),straw[0])
        for i in range(30):
            u=-.268+1.939*(i+.5)/30
            for k in (-1,0,1):
                ry=u+k*.015
                rod(roof(side,a,ry,.025),roof(side,min(1.09,b+uniform(.024,.121)),
                                             ry+uniform(-.025,.025),.059),
                    uniform(.008,.015),choice(straw),r2=.0018,sides=4)
rod((x,-.309,2.023),(x+.012,1.716,2.009),.065,oak[1],oak[2],sides=9)
for ry in (-.20,.64,1.59):
    for band in (-.025,0,.026):
        for i in range(13):
            def p(j):
                a=j*2*pi/13
                return (x+.076*cos(a),ry+band,2.021+.075*sin(a))
            rod(p(i),p(i+1),.01,rope,sides=5)
part("02 | Layered rye thatch",0)

def sheaf(cx,cy,h,r):
    for i in range(31):
        a=i*2*pi/31
        n=uniform(.73,1.02)
        p0=(cx+n*r*cos(a),cy+n*r*sin(a),.024)
        p1=(cx+r*.54*cos(a),cy+r*.54*sin(a),h*.51)
        p2=(cx+r*.82*cos(a),cy+r*.82*sin(a),h*uniform(.85,1.075))
        mat=choice(grain)
        rod(p0,p1,.010,mat,sides=5)
        rod(p1,p2,.01,mat,r2=.005,sides=5)
        rod((p2[0]-.009,p2[1],p2[2]-.047),p2,.018,mat,r2=.006,sides=6)
    for z in (h*.507,h*.554):
        for i in range(13):
            def p(j):
                a=j*2*pi/13
                return (cx+r*.60*cos(a),cy+r*.60*sin(a),z+.006*sin(a))
            rod(p(i),p(i+1),.013,rope,sides=5)
for u,v,h,r in [(-.677,-.55,.621,.156),(-.994,-.723,.551,.148),
                (-.702,-.906,.537,.149)]:
    sheaf(u,v,h,r)

mat_x,mat_y=.331,-1.185
box(straw[0],mat_x,mat_y,.022,1.345,.954,.036)
for row in range(12):
    for col in range(16):
        u=mat_x+(col-7.5)*.081
        v=mat_y+(row-5.5)*.075
        if (row+col)%2:
            box(grain[(row+col)%3],u,v,.044,.080,.046,.023)
        else:
            box(grain[(row+col)%3],u,v,.042,.044,.073,.023)
for side in (-1,1):
    beam(rope,(mat_x-.673,mat_y+side*.466,.047),(mat_x+.67,mat_y+side*.466,.047),.041)
    beam(rope,(mat_x+side*.665,mat_y-.48,.047),(mat_x+side*.665,mat_y+.477,.047),.041)
# Rake rests diagonally across the threshing mat.
rod((-.048,-.62,.12),(.497,-1.526,.101),.025,oak[1],sides=8)
a,b=Vector((.235,-1.672,.113)),Vector((.765,-1.38,.113))
beam(oak[2],a,b,.081,.069)
for i in range(7):
    p=a.lerp(b,(i+.5)/7)
    beam(oak[0],p,p+Vector((.064,-.096,-.058)),.037)
part("03 | Wheat sheaves, threshing mat and rake")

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
scene.render.filepath=str(root/"art/farm-I-4x4-grid.png")
bpy.ops.wm.save_as_mainfile(filepath=str(root/"art/farm-I-4x4.blend"))
bpy.ops.render.render(write_still=True)

guide.hide_render=True
floor.is_shadow_catcher=True
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=512
aim(0,0,9)
camera.location.z+=.7
scene.render.filepath=str(root/"assets/castle/farm-I-4x4.png")
bpy.ops.render.render(write_still=True)
