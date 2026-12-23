"""Weathered stage-I barracks. Build with Blender -b -P art/barracks_I.py."""
import sys
from pathlib import Path
from math import cos, exp, pi, sin
from random import choice, seed, uniform

import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"art"))
from model import aim, box, camera, faces, finish, floor, material, scene, sun, surfaces, vertices
from citadel import painted_material as paint, stone_block, plinth

seed(165)
logs=[paint("Rain-darkened pine","362a24",m,"977c64",(2.3,.33,1.8))
      for m in ("6d5645","5b4739","79604c","644c3e","796351")]
smoked=[paint("Reclaimed shake","352c25",m,"998368",(2.1,2.1,.42))
        for m in ("514237","665546","756353","5b5147","625141")]
beam_wood=paint("Worn oak","483324","88674c","b4916a",(2.4,2.4,.28))
repair=paint("Split repair timber","493325","967659","bb9d76",(2,2,.29))
cut=paint("Exposed wood","583f2b","a9875f","bca484",(1,1,1))
moss=paint("Footing moss","394232","596048","7a7851",(2,2,2))
iron=paint("Tarnished iron","252425","575557","818281",(1,1,1))
cloth=paint("Faded teal linen","263537","526c6a","7d9898",(2,2,1))
flax=material("Off-white embroidery","c1bba4")
shield_red=material("Faded oxide paint","835b4e")
shadow=material("Window recess","2a241f")
parts=[]

def face(ix,mat):
    faces.append(tuple(ix))
    surfaces.append(mat)

def part(name,bevel=.004):
    parts.append(finish(name,0,0,bevel))

def bar(mat,a,b,w,d=None):
    a,b=Vector(a),Vector(b)
    v=b-a
    box(mat,*((a+b)*.5),w,d or w,v.length,v.to_track_quat("Z","Y").to_euler())

def rod(a,b,r,mat,end=None,r2=None,sides=8):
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

width,depth=2.42,2.60
mid=.24
front,back=mid-depth/2,mid+depth/2
left,right=-width/2,width/2
door_l,door_r=-.695,.504
eave=1.617
stone_block(0,mid,.036,width+.146,depth+.134,2,.135,plinth)
box(shadow,0,mid,.861,width-.117,depth-.12,1.135)
for row in range(10):
    z=.314+row*.137
    front_segments=[(left,door_l),(door_r,right)] if row<9 else [(left,right)]
    for l,r in front_segments:
        rod((l-.018,front,z),(r+.032,front,z+uniform(-.025,.02)),uniform(.071,.087),choice(logs),cut)
    rod((left-.033,back,z),(right+.040,back,z+uniform(-.02,.024)),.081,choice(logs),cut)
    for edge_x in (left,right):
        rod((edge_x,front-.05,z),(edge_x,back+.063,z+uniform(-.019,.025)),uniform(.072,.086),choice(logs),cut)
for edge_x in (left,right):
    for yy in (front,back):
        bar(beam_wood,(edge_x,yy,.17),(edge_x+uniform(-.037,.038),yy,1.618),.166,.177)
        for z in (.274,1.384):
            box(iron,edge_x,yy,z,.184,.198,.064)
for i in range(26):
    y=uniform(front-.015,back+.024)
    w=uniform(.064,.207)
    box(moss,right+.078,y,uniform(.049,.142),.022,w,uniform(.03,.07),(uniform(-.23,.23),0,0))
for i in range(11):
    x=uniform(-1.22,1.21)
    box(moss,x,front-.071,uniform(.084,.142),uniform(.055,.175),.032,.04)
part("01 | Weathered logs and mossy footing")

x0=(door_l+door_r)/2
for i in range(10):
    x=door_l+(i+.5)*(door_r-door_l)/10
    bar(choice(logs+[repair]),(x,front-.062,.239+uniform(-.017,.018)),
        (x+uniform(-.012,.013),front-.071,1.392),.115,.096)
for x in (door_l-.015,door_r+.011):
    bar(beam_wood,(x,front-.092,.24),(x,front-.092,1.488),.145,.147)
bar(beam_wood,(door_l-.123,front-.086,1.43),(door_r+.123,front-.097,1.458),.167,.203)
for s in (-1,1):
    for z in (.502,1.14):
        box(iron,x0+s*.33,front-.125,z,.538,.05,.077)
        for offset in (-.185,0,.187):
            box(cut,x0+s*.33+offset,front-.154,z,.027,.014,.025)
    rod((x0+s*.095,front-.169,.737),(x0+s*.095,front-.191,.796),.021,iron)
for i in range(2):
    for j in range(4):
        box(choice(plinth),x0+(j-1.5)*.367,front-.35+i*.148,.065+i*.065,
            uniform(.349,.365),.217,.129+i*.13,(0,0,uniform(-.022,.025)))

windows=((-.143,False),(.875,True))
for y,boarded in windows:
    box(shadow,right+.079,y,1.049,.057,.434,.355)
    for s in (-1,1):
        box(beam_wood,right+.117,y,1.05+s*.207,.132,.538,.072)
        box(beam_wood,right+.122,y+s*.223,1.053,.111,.066,.381)
    if boarded:
        for i in range(3):
            box(repair,right+.170,y+(-1)**i*.025,.922+i*.116,.089,.51,.077,
                ((-1)**i*.055,0,0))
            for s in (-1,1):
                box(iron,right+.225,y+s*.18,.922+i*.116,.02,.031,.029)
    else:
        for i in range(5):
            box(choice(logs),right+.112,y+(i-2)*.074,1.055,.047,.07,.309)
for y in (front+.337,.367):
    # Keep the timber head clear of both window frames, including its lean.
    assert all(abs(y+.018-center)>.268+.08 for center,_ in windows)
    sx=1.740
    stone_block(sx,y,.013,.302,.327,1,.112,plinth)
    bar(repair,(sx,y,.118),(right+.113,y+.018,1.129),.157,.159)
    for z in (.767,.994):
        t=(z-.118)/(1.129-.118)
        box(iron,sx+(right+.113-sx)*t+.086,y+.018*t,z,.045,.053,.051,(0,-.409,0))
part("02 | Entry, boarded window and bracing")

# Only the exposed slope sags. A single continuous deck supports every shake.
roof_front,roof_back=front-.178,back+.178
def roof_point(side,t,v,height=0):
    u=2*(v-mid)/(roof_back-roof_front)
    ridge_raise=.115*abs(u)**3
    sag=.252*exp(-((v-.681)/.435)**2-((t-.56)/.24)**2) if side>0 else 0
    return (side*1.448*t,v,2.77-1.11*t-.075*t*t+ridge_raise*(1-.63*t)-sag+height)

def tile(side,pts,mat):
    ix=len(vertices)
    vertices.extend(pts+[tuple((x,y,z-.053)) for x,y,z in pts])
    loops=[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
    for loop in loops:
        face((ix+i for i in (loop if side>0 else loop[::-1])),mat)

for side in (-1,1):
    for row in range(13):
        for col in range(20):
            a,b=row/13,(row+1)/13
            p=roof_front+(roof_back-roof_front)*col/20
            q=roof_front+(roof_back-roof_front)*(col+1)/20
            tile(side,[roof_point(side,a,p,-.014),roof_point(side,b,p,-.014),
                       roof_point(side,b,q,-.014),roof_point(side,a,q,-.014)],smoked[0])
    for row in range(8):
        a,b=row/8,(row+1)/8
        n=16
        bounds=[roof_front]+[roof_front+(roof_back-roof_front)*(i+(.36 if row%2 else -.10)
                +uniform(-.105,.10))/n for i in range(1,n)]+[roof_back]
        for l,r in zip(bounds,bounds[1:]):
            drift=uniform(-.021,.028)
            stop=b+uniform(.012,.049)
            # The visible tail of the tile is lifted for an overlapping course.
            pts=[roof_point(side,a,l,.027),roof_point(side,stop,l+drift,.058),
                 roof_point(side,stop,r+drift-.018,.057),roof_point(side,a,r-.013,.025)]
            tile(side,pts,choice(smoked))
            if uniform(0,1)<.23:
                u=l+(r-l)*uniform(.22,.71)
                bar(logs[0],roof_point(side,a+.055,u,.034),
                    roof_point(side,stop-.012,u+.006,.057),.007)
    for yy in (roof_front,roof_back):
        for i in range(16):
            p,q=roof_point(side,i/16,yy,-.024),roof_point(side,(i+1)/16,yy,-.024)
            bar(beam_wood,p,q,.115,.114)
        for i in range(9):
            a,b=i/9,(i+1)/9
            p,q=roof_point(side,a,yy,-.079),roof_point(side,b,yy,-.079)
            r=len(vertices)
            vertices.extend([(p[0],yy,eave-.144),(q[0],yy,eave-.144),q,p])
            face(range(r,r+4),logs[i%len(logs)])

for i in range(20):
    y0=roof_front+(roof_back-roof_front)*i/20
    y1=roof_front+(roof_back-roof_front)*(i+1)/20
    bar(beam_wood,roof_point(1,0,y0,.085),roof_point(1,0,y1,.085),.165,.151)
part("03 | Continuous sagging shake roof",.006)

# One frayed unit banner on the front post, distinct from the timber facade.
flag_center,flag_top,flag_y=-1.047,1.309,front-.197
def flag_point(u,v):
    hem=1-.132*cos(3*u*pi)**2-.075*sin(11*u*pi)**2
    return (flag_center+u*.396,flag_y-.025*sin(u*6+v*5),flag_top-v*.697*hem)
for i in range(20):
    for j in range(15):
        u,v=i/20-.5,j/15
        k=len(vertices)
        vertices.extend((flag_point(u,v),flag_point(u+.05,v),flag_point(u+.05,v+1/15),flag_point(u,v+1/15)))
        face(range(k,k+4),cloth)
for s in (-1,1):
    for i in range(12):
        def p(j):
            x,y,z=flag_point(s*(-.26+.52*j/12),.224+.478*j/12)
            return (x,y-.018,z)
        bar(flax,p(i),p(i+1),.019,.011)
    x,y,z=flag_point(s*.26,.224)
    bar(flax,(x,y-.018,z),flag_point(s*.346,.137),.026)
rod((flag_center-.278,flag_y,flag_top+.024),(flag_center+.272,flag_y,flag_top+.024),.026,beam_wood,cut)

# Two worn training shields rest in a low rack. Keep the entrance free.
rack_y=front-.309
for x in (.608,1.413):
    bar(beam_wood,(x,rack_y-.119,.029),(x,rack_y+.061,.501),.062)
    bar(beam_wood,(x,rack_y+.197,.028),(x,rack_y+.068,.451),.053)
for z in (.092,.468):
    rod((.569,rack_y+.07,z),(1.455,rack_y+.07,z+.008),.038,beam_wood,cut)
for i,x in enumerate((.821,1.205)):
    front_center=Vector((x,rack_y-.022,.269))
    behind=front_center+Vector((0,.062,.025))
    rod(front_center,behind,.176,iron,beam_wood,sides=20)
    for sector in range(16):
        a,b=sector*pi/8,(sector+1)*pi/8
        def p(t):
            return front_center+Vector((.164*cos(t),-.013-.061*sin(t),.152*sin(t)))
        index=len(vertices)
        vertices.extend((front_center+Vector((0,-.012,0)),p(a),p(b)))
        face(range(index,index+3),[flax,cloth if i==0 else shield_red][int(sector/4)%2])
    rod(front_center+Vector((0,-.034,0)),front_center,.041,iron,sides=12)
box(smoked[2],1.687,1.121,.029,.251,.137,.037,(0,0,.389))
box(plinth[0],1.726,1.318,.058,.143,.121,.113,(.16,.22,.043))
part("04 | Frayed standard and training shields")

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
scene.render.filepath=str(root/"art/barracks-I-4x4-grid.png")
bpy.ops.wm.save_as_mainfile(filepath=str(root/"art/barracks-I-4x4.blend"))
bpy.ops.render.render(write_still=True)

guide.hide_render=True
floor.is_shadow_catcher=True
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=512
aim(0,0,9)
camera.location.z+=.7
scene.render.filepath=str(root/"assets/castle/barracks-I-4x4.png")
bpy.ops.render.render(write_still=True)
