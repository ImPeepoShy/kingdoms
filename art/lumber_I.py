"""Blender generator for the stage-I woodcutter's 4 x 4 dwelling."""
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

seed(760)
timber=[paint("Rough pine","372921",m,"a7815c",(2,2,.25))
        for m in ("6d5038","78593e","826448","694b38")]
bark=[paint("Pine bark","33251f",m,"997359",(2,2,.33))
      for m in ("54392c","614833","73533b")]
cut=paint("End grain","5e4130","a68256","d9bc85",(2,2,1))
rope=paint("Hemp rope","58432c","98805a","c5a475",(2,2,2))
thatch=[paint("Roof straw","483725",m,"bd9d60",(1.8,1.8,.7))
        for m in ("85683c","997844","a7854c","937649","a28953","735b39")]
reed=[paint("Dry reed","56432d",m,"e1bd78",(2,2,.1))
      for m in ("9d7745","af8c53","cfa665","ba965b")]
patch=[paint("Bark patches","3e342a",m,"8f7e67",(2,2,.5)) for m in ("67604e","7b6e59","615947")]
clay=paint("Daub","45382c","776049","a28466",(1.4,1.4,1.9))
wattle=paint("Woven willow","35291e","775638","a98554",(1.6,1.6,.24))
stone=[paint("Fieldstone","353433",m,"a29a8c",(1.6,1.6,1.6)) for m in ("686258","746b5f","575652")]
soil=paint("Tamped earth","4b382d","7c624c","9a805f",(1.1,1.1,1))
iron=paint("Battered iron","2d2b2c","5c5b5e","a9a9a1",(1,1,1))
edge=material("Worn edge","9b9b93")
parts=[]

def part(name,bevel=.012):
    parts.append(finish(name,0,0,bevel))

def face(indices,mat):
    faces.append(tuple(indices))
    surfaces.append(mat)

def board(mat,a,b,width,depth=None):
    a,b=Vector(a),Vector(b)
    v=b-a
    box(mat,*((a+b)*.5),width,depth or width,v.length,v.to_track_quat("Z","Y").to_euler())

def rod(a,b,r,mat,end=None,r2=None,sides=7,jitter=.09):
    """Tapered roundwood or straw. Keep a single closed mesh per piece."""
    a,b=Vector(a),Vector(b)
    axis=b-a
    if axis.length<.0001:
        return
    q=axis.to_track_quat("Z","Y")
    start=len(vertices)
    radius_factors=[uniform(1-jitter,1+jitter) if jitter else 1 for _ in range(sides)]
    for p,radius in ((a,r),(b,r if r2 is None else r2)):
        for k,f in enumerate(radius_factors):
            angle=k*2*pi/sides
            vertices.append(p+q@Vector((radius*f*cos(angle),radius*f*sin(angle),0)))
    face(range(start+sides-1,start-1,-1),end or mat)
    face(range(start+sides,start+2*sides),end or mat)
    for k in range(sides):
        j=(k+1)%sides
        face((start+k,start+j,start+j+sides,start+k+sides),mat)

def rock(x,y,rx,ry,h,mat):
    start=len(vertices)
    for height,scale in ((.018,.79),(.34*h,1),(.85*h,.76),(h,.39)):
        for i in range(7):
            a=2*pi*i/7
            f=uniform(.88,1.12)
            vertices.append((x+rx*scale*f*cos(a),y+ry*scale*f*sin(a),height))
    face(range(start+21,start+28),mat)
    face(range(start+6,start-1,-1),mat)
    for row in range(3):
        for i in range(7):
            j=(i+1)%7
            face((start+row*7+i,start+row*7+j,start+(row+1)*7+j,start+(row+1)*7+i),mat)

# Main wall lines taper slightly in toward the top.
y_front,y_back=-1.071,1.294
left,right=-1.283,1.299
door_l,door_r=-.50,.43
eaves=1.65
box(soil,0,.112,.027,2.60,2.35,.052)
for x in (-1.24,1.25):
    for y in (-1.02,1.24):
        rock(x,y,.23,.22,.21,choice(stone))
board(timber[0],(left,1.21,.20),(right,1.21,.23),.153,.163)
for a,b in ((left,door_l),(door_r,right)):
    board(timber[0],(a,-1.015,.20),(b,-1.015,.23),.153,.163)
for x in (left,right):
    board(timber[1],(x,y_front,.22),(x,y_back,.245),.161,.145)
for i in range(9):
    h=.291+.149*i
    for a,b in [(left,door_l),(door_r,right)]:
        dz=uniform(-.025,.025)
        board(choice(timber),(a+.039,y_front+.011,h+dz),(b-.026,y_front+.019,h),.143,.136)
    board(choice(timber),(left,1.16,h),(right,1.17,h+uniform(-.022,.025)),.144,.146)
    board(choice(timber),(right-.016,-1.03,h),(right,1.198,h+uniform(-.02,.022)),.145,.147)
# Mud plaster survives in patches over the willow weave on the exposed side.
box(clay,left+.113,.114,.877,.132,2.35,1.338)
for i in range(12):
    y=-.942+i*.187
    rod((left+.015,y,.255),(left+.008,y+.019,1.526),.023,wattle,sides=6)
for i in range(12):
    z=.28+i*.102
    for y_index in range(11):
        y=-.99+y_index*.198
        x=left-.018+.019*((y_index+i)%2)
        rod((x,y,z),(2*left-x,y+.218,z+uniform(-.013,.014)),.021,wattle,sides=5)
for y,z,sy,sz in [(-.56,.44,.30,.15),(.10,1.251,.47,.21),(.64,.53,.27,.25),(-.84,1.167,.21,.23),(.94,1.06,.22,.18)]:
    start=len(vertices)
    for k in range(9):
        a=k*2*pi/9
        r=uniform(.82,1.14)
        vertices.append((left-.045+uniform(-.011,.012),y+sy*r*cos(a),z+sz*r*sin(a)))
    face(range(start+8,start-1,-1),clay)
for a,b in [((left-.084,-.877,.1),(left+.036,-.74,1.601)),
            ((left-.098,1.015,.12),(left+.044,1.075,1.63)),
            ((right+.05,-1.115,.115),(right-.034,-1.046,1.64))]:
    board(timber[1],a,b,.137,.17)
# Doorway is open above a low salvaged threshold.
board(timber[2],(door_l,-1.143,.128),(door_l+.023,-1.119,1.603),.137)
board(timber[0],(door_r,-1.15,.12),(door_r-.02,-1.121,1.595),.14)
board(timber[2],(door_l-.13,-1.14,1.563),(door_r+.137,-1.14,1.604),.18)
board(timber[0],(door_l-.02,-1.135,.083),(door_r+.028,-1.14,.073),.083,.18)
for x in (-1.18,1.18):
    rod((x,-1.29,1.605),(x,1.432,1.592),.075,bark[0],cut,sides=9)
part("01 | Wattle, clay and rough timber")

# Roof profile with a restrained sag at the middle of the ridge. Both slopes
# share these coordinates, including the gables and the bark repairs.
ridge_x=-.065
half_run=1.57
ridge_z=2.92
ridge_center=.115
ridge_half=1.48

def roof_point(side,t,v,z_offset=0):
    return (ridge_x+side*half_run*t,v,
            ridge_z-.102*(1-((v-ridge_center)/ridge_half)**2)-1.245*t-.155*t**2+z_offset)

for side in (-1,1):
    for row in range(10):
        a,b=row/10,(row+1)/10
        for col in range(16):
            l=ridge_center+ridge_half*(col/8-1)
            r=l+ridge_half/8
            start=len(vertices)
            vertices.extend([roof_point(side,a,l,-.043),roof_point(side,b,l,-.043),
                             roof_point(side,b,r,-.043),roof_point(side,a,r,-.043)])
            order=range(start,start+4)
            face(order if side>0 else reversed(order),thatch[0])
    for y in (y_front+.019,y_back-.067):
        for i in range(7):
            x0,x1=i/7,(i+1)/7
            a,b=roof_point(side,x0,y,-.066),roof_point(side,x1,y,-.066)
            start=len(vertices)
            vertices.extend([(a[0],y,1.552),(b[0],y,1.552),b,a])
            face(range(start,start+4),choice(timber))
        board(timber[1],(left+.038,y-.022,1.557),(right-.076,y-.022,1.559),.137,.156)
        for t in (.26,.57,.84):
            board(timber[0],roof_point(side,t,y,-.076),roof_point(side,t+.025,y,1.62-roof_point(side,t+.025,y)[2]),.094)
part("02 | Rafters and gables")

# Two or three layers of uneven bundles over a continuous waterproof base.
for side in (-1,1):
    for row in range(6):
        high=row*.166
        for i in range(39):
            y=ridge_center+ridge_half*((i+.5)/19.5-1)+uniform(-.025,.025)
            low=min(1.09,high+uniform(.21,.32))
            turn=uniform(-.028,.028)
            m=choice(thatch)
            for k in (-1,0,1):
                a=roof_point(side,high,y+k*.016,.035+uniform(-.01,.018))
                b=roof_point(side,low,y+k*.017+turn,.055 if low<.96 else .016)
                rod(a,b,uniform(.008,.015),m,r2=.0015,sides=4,jitter=0)
    for t,y,w,d in ((.23,-.33,.30,.34),(.57,.84,.30,.27),(.72,.15,.22,.21)):
        for i in range(3):
            band_y=y+(i-1)*w/2.65
            a=t+uniform(-.043,.061)
            b=t+d+uniform(-.033,.026)
            width=w*uniform(.32,.44)
            coords=[(a+.011,band_y-width/2),(a,band_y+width*.21),
                    (a+.083,band_y+width*.52),(b-.043,band_y+width*.43),
                    (b-.008,band_y+.012),(b-.061,band_y-width*.17),
                    (b,band_y-width*.43),(b-.102,band_y-width*.49)]
            start=len(vertices)
            n=len(coords)
            for h in (.062,.099):
                vertices.extend(roof_point(side,u,v,h+uniform(-.008,.01))
                                for u,v in coords)
            face(range(start+n,start+2*n),patch[i])
            for j in range(n):
                k=(j+1)%n
                face((start+j,start+k,start+n+k,start+n+j),patch[i])
for offset in (-.058,.064):
    steps=16
    for i in range(steps):
        y0,y1=-1.42+3.095*i/steps,-1.42+3.095*(i+1)/steps
        def ridge(y):
            x,_,z=roof_point(1,0,y,.055)
            return (x+offset,y,z)
        rod(ridge(y0),ridge(y1),.061,bark[1],cut,sides=8)
for center in (-1.18,.13,1.42):
    p=roof_point(1,0,center,.048)
    for band in (-.028,.014,.052):
        coords=[(p[0]+.142*cos(i*pi/10),center+band+.006*sin(i*pi/10),
                 p[2]+.086*sin(i*pi/10)) for i in range(21)]
        for a,b in zip(coords,coords[1:]):
            rod(a,b,.013,rope,sides=5,jitter=0)
part("03 | Straw bundles, bark repairs and bound ridge",0)

# Straw strands converge at the right tie and spread below it.
rod((-.47,-1.171,1.443),(.423,-1.169,1.462),.023,wattle,cut)
for i in range(39):
    u=i/38
    top=-.424+.818*u
    tie=.191+.148*u
    end=.173+.252*u
    low=.138+uniform(-.047,.212)
    points=[(top,-1.188,1.447),
            (top*.55+tie*.45,-1.224,1.089+.047*sin(u*pi)),
            (tie,-1.259,.743+uniform(-.022,.03)),
            (end,-1.202-uniform(0,.039),low)]
    m=choice(reed)
    for a,b in zip(points,points[1:]):
        rod(a,b,uniform(.009,.015),m,r2=.004 if b==points[-1] else .011,sides=5,jitter=0)
for band in (-.025,0,.026):
    for i in range(12):
        def p(j):
            a=j*pi/6
            return (.272+.103*cos(a),-1.248+.042*sin(a),.745+band+.007*cos(a))
        rod(p(i),p(i+1),.012,rope,sides=5,jitter=0)
for x in (-.38,-.16,.06,.27,.39):
    coords=[(x,-1.171+.033*cos(i*pi/5),1.449+.032*sin(i*pi/5)) for i in range(11)]
    for a,b in zip(coords,coords[1:]):
        rod(a,b,.01,rope,sides=5,jitter=0)
part("04 | Tied reed curtain",.003)

# The hut is a sleeping cubby. Leave most of the frontage to the outdoor
# work area and retain the original wall, roof and curtain construction.
for obj in parts:
    for v in obj.data.vertices:
        v.co.x=v.co.x*.62+.68
        v.co.y=v.co.y*.62+.37
        v.co.z*=.68

# The shelter projects forward from the entrance and drains toward the yard.
shelter_left,shelter_right=-.95,.49
shelter_back,shelter_front=-.296,-1.774
high,low=1.006,.822
work_area_shift=1.12

def shift_work_area():
    for i,(x,y,z) in enumerate(vertices):
        vertices[i]=(x+work_area_shift,y,z)

def canopy_point(t,x,lift=0):
    return (x,shelter_back+(shelter_front-shelter_back)*t,high+(low-high)*t+lift)

for x in (-.864,.405):
    rod((x,-1.64,.059),(x+.019,-1.62,.819),.063,bark[1],cut,
        r2=.049,sides=8)
    rock(x,-1.64,.105,.113,.104,choice(stone))
    rod((x,-1.615,.585),(x,-1.296,.838),.042,timber[0],cut,sides=7)
    rod((x,-.375,.079),(x,-.363,.986),.049,bark[0],cut,r2=.043)
    rock(x,-.375,.09,.089,.092,stone[0])
for t in (.055,.9):
    rod(canopy_point(t,shelter_left,-.073),
        canopy_point(t,shelter_right,-.068),.062,bark[1],cut,sides=8)
for x in (-.895,-.61,-.32,-.03,.26,.435):
    rod(canopy_point(0,x,-.067),canopy_point(1,x,-.032),
        .035,timber[1],cut,sides=7)

# Rough straw on a continuous mat, with staggered courses hanging over the lip.
for row in range(4):
    a,b=row/4,(row+1)/4
    for i in range(12):
        l=shelter_left+i*(shelter_right-shelter_left)/12
        r=l+(shelter_right-shelter_left)/12
        start=len(vertices)
        vertices.extend([canopy_point(a,l),canopy_point(b,l),
                         canopy_point(b,r),canopy_point(a,r)])
        face(range(start,start+4),thatch[0])
    for i in range(32):
        x=shelter_left+(i+.5)*(shelter_right-shelter_left)/32
        a0=a+uniform(-.007,.014)
        b0=b+uniform(.019,.098)
        for k in (-1,0,1):
            u=x+.016*k
            rod(canopy_point(a0,u,.028),
                canopy_point(b0,u+uniform(-.022,.022),.038 if row<3 else .014),
                uniform(.008,.015),choice(thatch),r2=.0015,sides=4,jitter=0)
rod(canopy_point(0,shelter_left+.036,.063),canopy_point(0,shelter_right-.038,.061),
    .049,bark[1],cut,sides=7)
shift_work_area()
part("05 | Front work shelter with straw roof",.004)

# Hand tools and a day's wood supply sit under the canopy.
for i,(x,y,l,r,z) in enumerate([(-.92,-1.403,.65,.128,.142),(-.95,-1.661,.63,.123,.132),
                   (-.94,-1.523,.66,.109,.31)]):
    rod((x-l/2,y,z),(x+l/2,y+.029,z+.014),r,bark[i%len(bark)],cut,sides=9)
    for dx in (-.028,.016,.051):
        board(timber[2],(x-l/2+.03,y+dx,z+r*.91),(x+l/2-.022,y+dx+.02,z+r*.91),.015)
for i,(x,y,z) in enumerate(vertices):
    vertices[i]=(x+.383,y+.438,z)
block_start=len(vertices)
rod((.89,-1.56,.016),(.88,-1.55,.414),.243,bark[0],cut,.199,sides=11)
for i in range(9):
    a=2*pi*i/9
    rod((.89+.244*cos(a),-1.56+.234*sin(a),.036),
        (.88+.177*cos(a),-1.55+.161*sin(a),.342),.035,bark[i%3],sides=6)
rod((1.17,-1.745,.084),(.88,-1.523,.65),.027,timber[2],r2=.034,sides=9)
outline=[(.923,.633),(.804,.636),(.689,.679),(.675,.525),(.703,.485),(.824,.546),(.953,.552)]
for y in (-1.551,-1.48):
    start=len(vertices)
    vertices.extend([(x,y,z) for x,z in outline])
    face(range(start,start+len(outline)),iron)
for i in range(len(outline)):
    j=(i+1)%len(outline)
    face((start-len(outline)+i,start-len(outline)+j,start+j,start+i),edge if i in (2,3) else iron)
for i in range(12):
    x,y=uniform(.63,1.32),uniform(-1.91,-1.74)
    rod((x,y,.019),(x+uniform(-.07,.06),y+uniform(.02,.07),.022),.013,cut,r2=.006,sides=4)
for i in range(block_start,len(vertices)):
    x,y,z=vertices[i]
    vertices[i]=(x-.652,y+.072,z*.89)
rock(-.397,-1.03,.126,.100,.098,choice(stone))
shift_work_area()
for x,y,r in [(-.280,.371,.105),(1.428,.33,.13),(.65,-.50,.08),(.30,-.69,.09)]:
    rock(x,y,r,r*.79,r*.78,choice(stone))
part("06 | Chopping block, axe and firewood",.006)

# Common building orientation: the door faces negative Y like the quarry hut.
bpy.context.view_layer.update()
depsgraph=bpy.context.evaluated_depsgraph_get()
extent=max(abs((obj.matrix_world@v.co)[axis]) for obj in parts
           for v in obj.evaluated_get(depsgraph).data.vertices for axis in (0,1))
assert extent<=2,extent
print(f"Maximum extent from plot center: {extent:.3f} cells (limit 2)")

# Match the 2.5D project camera and keep the preview grid out of the sprite.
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
scene.render.filepath=str(root/"art/lumber-I-4x4-grid.png")
bpy.ops.wm.save_as_mainfile(filepath=str(root/"art/lumber-I-4x4.blend"))
bpy.ops.render.render(write_still=True)

guide.hide_render=True
floor.is_shadow_catcher=True
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=512
aim(0,0,9)
camera.location.z+=.7
scene.render.filepath=str(root/"assets/castle/lumber-I-4x4.png")
bpy.ops.render.render(write_still=True)
